import {
  applyActionSerialized,
  RoomCommitStoreError,
  type RoomCommitStore,
} from './game-room-commit'
import { forwardToPayloadRoomRoute } from './game-room-routes'
import { isRoomAction, type RoomAction, type RoomState } from './game-room-state'
import { applyLocalRoomAction, shouldUseLocalGameRooms } from './local-game-rooms'

/**
 * Payload stores each room as a single document, so every action is a
 * read-modify-write. Two safeguards keep concurrent players from erasing each
 * other's changes:
 *
 * 1. An in-process mutex serializes actions that land on the same instance.
 * 2. A unique `game-room-commits` row per `<roomId>:<revision>` acts as an
 *    atomic compare-and-swap across instances (see `game-room-commit.ts`).
 *    That is what makes writes safe on Vercel, where several lambdas can run
 *    at the same time.
 */
type RoomLockGlobal = typeof globalThis & {
  __puzzleRoomLocks?: Map<string, Promise<unknown>>
}

const globalForLocks = globalThis as RoomLockGlobal
const roomLocks = (globalForLocks.__puzzleRoomLocks ??= new Map<string, Promise<unknown>>())

// A claim is held for at most one action. If the instance that created it dies
// before writing, another instance may take the claim over after this window.
// It is comfortably longer than a warm in-process read + write, so a claim is
// only reclaimed when its owner is really gone.
const COMMIT_LEASE_MS = 20_000

// Markers are only needed while a claim could still be racing. Pruning by age
// (rather than by revision distance) guarantees a slow instance cannot have its
// marker removed while it may still be writing.
const COMMIT_MAX_AGE_MS = 10 * 60_000

function withRoomLock<T>(key: string, run: () => Promise<T>): Promise<T> {
  const previous = roomLocks.get(key) ?? Promise.resolve()
  const next = previous.then(run, run)
  const guard = next.then(
    () => undefined,
    () => undefined,
  )
  roomLocks.set(key, guard)
  void guard.then(() => {
    if (roomLocks.get(key) === guard) roomLocks.delete(key)
  })
  return next
}

function actionError(message: string, status: number) {
  return Response.json({ errors: [{ message }] }, { status })
}

type ForwardMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE'

/**
 * Calls Payload's own REST handler in-process, so collection access rules
 * (including the room-code header) stay in force.
 */
function forwardPayload(
  request: Request,
  method: ForwardMethod,
  path: string,
  code: string,
  body?: unknown,
) {
  const url = new URL(`/api/${path}`, new URL(request.url).origin)
  const headers = new Headers({ 'x-room-code': code })
  if (body !== undefined) headers.set('content-type', 'application/json')

  const forwarded = new Request(url, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const slug = url.pathname
    .replace(/^\/api\//, '')
    .split('/')
    .filter(Boolean)
    .map((segment) => decodeURIComponent(segment))

  return forwardToPayloadRoomRoute(method, forwarded, slug)
}

async function readJson(response: Response) {
  return response.json().catch(() => null)
}

function errorMessage(data: unknown, fallback: string) {
  const candidate = data as { errors?: Array<{ message?: unknown }> } | null
  const message = candidate?.errors?.[0]?.message
  return typeof message === 'string' ? message : fallback
}

function toPayloadPatch(room: RoomState) {
  return {
    status: room.status,
    mode: 'multi',
    imageId: room.imageId || 'coast',
    pieceCount: String(room.pieceCount || '24'),
    level: room.level,
    hostId: room.hostId,
    players: room.players.map((player) => ({
      playerId: player.playerId,
      name: player.name,
      color: player.color,
      score: player.score,
      moves: player.moves || 0,
      connected: player.connected,
      lastSeen: player.lastSeen,
    })),
    messages: room.messages.map((message) => ({
      playerId: message.playerId,
      name: message.name,
      text: message.text,
      createdAt: message.createdAt,
    })),
    pieces: room.pieces,
    progress: room.progress,
    startedAt: room.startedAt || null,
    completedAt: room.completedAt || null,
    movingPieceId: room.movingPieceId || null,
    movingBy: room.movingBy || null,
    movingAt: room.movingAt || null,
    revision: room.revision || 0,
  }
}

type ClaimResult = 'claimed' | 'busy' | 'failed'

/**
 * Atomically claims the right to write `revision` for a room. The unique `key`
 * index means exactly one caller can create the marker; everyone else retries
 * against the room's newer state.
 */
async function claimRevision(
  request: Request,
  roomId: string,
  code: string,
  revision: number,
): Promise<ClaimResult> {
  const key = `${roomId}:${revision}`
  const record = { key, roomId, revision, code }

  const created = await forwardPayload(request, 'POST', 'game-room-commits', code, record)
  if (created.ok) return 'claimed'

  // The create failed; most likely another server already owns this revision.
  const existingResponse = await forwardPayload(
    request,
    'GET',
    `game-room-commits?where[key][equals]=${encodeURIComponent(key)}&limit=1&depth=0`,
    code,
  )
  if (!existingResponse.ok) return 'failed'

  const existing = await readJson(existingResponse)
  const doc = existing?.docs?.[0]
  if (!doc?.id) return 'failed'

  const createdAt = new Date(doc.createdAt || 0).getTime()
  if (!Number.isFinite(createdAt) || Date.now() - createdAt <= COMMIT_LEASE_MS) {
    return 'busy'
  }

  // A server claimed this revision and never finished (crash or timeout).
  const removed = await forwardPayload(
    request,
    'DELETE',
    `game-room-commits/${encodeURIComponent(String(doc.id))}`,
    code,
  )
  if (!removed.ok) return 'busy'

  const retried = await forwardPayload(request, 'POST', 'game-room-commits', code, record)
  return retried.ok ? 'claimed' : 'busy'
}

async function releaseRevision(request: Request, roomId: string, code: string, revision: number) {
  const key = `${roomId}:${revision}`
  const existingResponse = await forwardPayload(
    request,
    'GET',
    `game-room-commits?where[key][equals]=${encodeURIComponent(key)}&limit=1&depth=0`,
    code,
  )
  if (!existingResponse.ok) return

  const existing = await readJson(existingResponse)
  const doc = existing?.docs?.[0]
  if (!doc?.id) return

  await forwardPayload(
    request,
    'DELETE',
    `game-room-commits/${encodeURIComponent(String(doc.id))}`,
    code,
  )
}

function pruneCommits(request: Request, roomId: string, code: string, revision: number) {
  if (revision % 100 !== 0) return
  const cutoff = encodeURIComponent(new Date(Date.now() - COMMIT_MAX_AGE_MS).toISOString())
  const room = encodeURIComponent(roomId)
  void forwardPayload(
    request,
    'DELETE',
    `game-room-commits?where[roomId][equals]=${room}&where[createdAt][less_than]=${cutoff}`,
    code,
  ).catch(() => undefined)
}

function payloadStore(request: Request, id: string, code: string): RoomCommitStore {
  return {
    async readRoom(roomId) {
      const response = await forwardPayload(
        request,
        'GET',
        `game-rooms/${encodeURIComponent(roomId)}`,
        code,
      )
      if (response.status === 404) return null

      const data = await readJson(response)
      if (!response.ok) {
        throw new RoomCommitStoreError(
          errorMessage(data, 'Could not read the room.'),
          response.status,
        )
      }

      const room = (data?.doc || data) as RoomState | null
      if (!room || !Array.isArray(room.players) || !Array.isArray(room.pieces)) return null
      return room
    },

    async writeRoom(room) {
      const response = await forwardPayload(
        request,
        'PATCH',
        `game-rooms/${encodeURIComponent(id)}`,
        code,
        toPayloadPatch(room),
      )
      const data = await readJson(response)
      if (!response.ok) {
        throw new RoomCommitStoreError(
          errorMessage(data, 'Could not save the room.'),
          response.status,
        )
      }
      return (data?.doc || data) as RoomState
    },

    claimRevision(roomId, revision) {
      return claimRevision(request, roomId, code, revision)
    },

    releaseRevision(roomId, revision) {
      return releaseRevision(request, roomId, code, revision)
    },

    prune(roomId, revision) {
      pruneCommits(request, roomId, code, revision)
    },
  }
}

async function applyPayloadRoomAction(
  request: Request,
  id: string,
  code: string,
  action: RoomAction,
) {
  const result = await applyActionSerialized(payloadStore(request, id, code), id, action)
  if (!result.ok) return actionError(result.message, result.status)
  return Response.json({ doc: result.room })
}

export async function runRoomAction(request: Request, id: string, action: unknown) {
  const code = request.headers.get('x-room-code')?.trim().toUpperCase() || ''

  if (!/^[A-Z0-9]{6}$/.test(code)) {
    return actionError('A valid room code is required.', 400)
  }
  if (!isRoomAction(action)) {
    return actionError('That room action is not supported.', 400)
  }

  if (shouldUseLocalGameRooms()) {
    return applyLocalRoomAction(request, id, action)
  }

  return withRoomLock(`${code}:${id}`, () => applyPayloadRoomAction(request, id, code, action))
}
