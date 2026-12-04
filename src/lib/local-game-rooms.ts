import {
  applyRoomAction,
  isRoomAction,
  RoomActionError,
  type RoomState,
} from './game-room-state'

type LocalPlayer = {
  playerId: string
  name: string
  color: string
  score: number
  moves?: number
  connected: boolean
  lastSeen: string
}

type LocalPiece = {
  id: number
  row: number
  col: number
  x: number
  y: number
  group: number
  placed?: boolean
  locked?: boolean
}

type LocalMessage = {
  playerId: string
  name: string
  text: string
  createdAt: string
}

type LocalGameRoom = {
  id: string
  code: string
  mode: 'multi'
  status: 'lobby' | 'playing' | 'completed'
  imageId: string
  pieceCount: '24' | '50' | '80'
  level: number
  hostId: string
  players: LocalPlayer[]
  messages: LocalMessage[]
  pieces: LocalPiece[]
  progress: number
  startedAt?: string
  completedAt?: string
  movingPieceId?: string
  movingBy?: string
  movingAt?: string
  revision: number
  createdAt: string
  updatedAt: string
}

type LocalRoomGlobal = typeof globalThis & {
  __puzzleGameRooms?: Map<string, LocalGameRoom>
}

const globalForRooms = globalThis as LocalRoomGlobal
const rooms = (globalForRooms.__puzzleGameRooms ??= new Map())

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isPlayer(value: unknown): value is LocalPlayer {
  if (!isRecord(value)) return false
  return (
    typeof value.playerId === 'string' &&
    typeof value.name === 'string' &&
    typeof value.color === 'string' &&
    typeof value.score === 'number' &&
    typeof value.connected === 'boolean' &&
    typeof value.lastSeen === 'string'
  )
}

function isPiece(value: unknown): value is LocalPiece {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'number' &&
    typeof value.row === 'number' &&
    typeof value.col === 'number' &&
    typeof value.x === 'number' &&
    typeof value.y === 'number' &&
    typeof value.group === 'number'
  )
}

function isMessage(value: unknown): value is LocalMessage {
  if (!isRecord(value)) return false
  return (
    typeof value.playerId === 'string' &&
    typeof value.name === 'string' &&
    typeof value.text === 'string' &&
    typeof value.createdAt === 'string'
  )
}

function errorResponse(message: string, status: number) {
  return Response.json({ errors: [{ message }] }, { status })
}

async function readJson(request: Request) {
  try {
    return await request.json()
  } catch {
    return null
  }
}

function hasRoomCode(request: Request, code: string) {
  return request.headers.get('x-room-code')?.trim().toUpperCase() === code
}

function nextUpdatedAt(previous: string) {
  const timestamp = Math.max(Date.now(), new Date(previous).getTime() + 1)
  return new Date(timestamp).toISOString()
}

export function shouldUseLocalGameRooms() {
  const hasFigmaProject =
    process.env.FIGMA_EID ||
    process.env.FIGMA_CONTENT_API_CONTENT_SYSTEM_ID ||
    process.env.FIGMA_PROJECT_ID
  return process.env.NODE_ENV !== 'production' && !hasFigmaProject
}

export async function listLocalGameRooms(request: Request) {
  const url = new URL(request.url)
  const code = url.searchParams.get('where[code][equals]')?.trim().toUpperCase()
  if (!code || !/^[A-Z0-9]{6}$/.test(code) || !hasRoomCode(request, code)) {
    return errorResponse('A valid room code is required.', 400)
  }

  const room = [...rooms.values()].find((candidate) => candidate.code === code)
  return Response.json({ docs: room ? [room] : [], totalDocs: room ? 1 : 0 })
}

export async function createLocalGameRoom(request: Request) {
  const body = await readJson(request)
  if (!isRecord(body)) return errorResponse('The room request is invalid.', 400)

  const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : ''
  const pieceCount = body.pieceCount
  const players = body.players
  const pieces = body.pieces
  const hostId = body.hostId

  if (!/^[A-Z0-9]{6}$/.test(code)) {
    return errorResponse('Room codes must contain six letters or numbers.', 400)
  }
  if (rooms.has(code)) return errorResponse('That room code is already in use.', 409)
  if (
    typeof hostId !== 'string' ||
    !Array.isArray(players) ||
    players.length !== 1 ||
    !players.every(isPlayer) ||
    !Array.isArray(pieces) ||
    pieces.length === 0 ||
    pieces.length > 80 ||
    !pieces.every(isPiece) ||
    !['24', '50', '80'].includes(String(pieceCount))
  ) {
    return errorResponse('The room settings or starting player are invalid.', 400)
  }

  const now = new Date().toISOString()
  const room: LocalGameRoom = {
    id: crypto.randomUUID(),
    code,
    mode: 'multi',
    status: 'lobby',
    imageId: typeof body.imageId === 'string' ? body.imageId : 'coast',
    pieceCount: String(pieceCount) as LocalGameRoom['pieceCount'],
    level: 1,
    hostId,
    players,
    messages: [],
    pieces,
    progress: 0,
    revision: 0,
    createdAt: now,
    updatedAt: now,
  }

  rooms.set(code, room)
  return Response.json({ doc: room }, { status: 201 })
}

export async function getLocalGameRoom(request: Request, id: string) {
  const room = [...rooms.values()].find((candidate) => candidate.id === id)
  if (!room || !hasRoomCode(request, room.code)) {
    return errorResponse('Room not found. Check the room code and try again.', 404)
  }
  return Response.json({ doc: room })
}

export async function updateLocalGameRoom(request: Request, id: string) {
  const body = await readJson(request)
  if (!isRecord(body)) return errorResponse('The room update is invalid.', 400)

  const room = [...rooms.values()].find((candidate) => candidate.id === id)
  if (!room || !hasRoomCode(request, room.code)) {
    return errorResponse('Room not found. Check the room code and try again.', 404)
  }

  const players = body.players
  const messages = body.messages
  const pieces = body.pieces
  if (
    !Array.isArray(players) ||
    players.length === 0 ||
    players.length > 8 ||
    !players.every(isPlayer) ||
    !Array.isArray(messages) ||
    messages.length > 100 ||
    !messages.every(isMessage) ||
    !Array.isArray(pieces) ||
    pieces.length === 0 ||
    pieces.length > 80 ||
    !pieces.every(isPiece)
  ) {
    return errorResponse('The room update contains invalid players, messages, or pieces.', 400)
  }

  const status =
    body.status === 'playing' || body.status === 'completed' || body.status === 'lobby'
      ? body.status
      : room.status
  const updated: LocalGameRoom = {
    ...room,
    status,
    imageId: typeof body.imageId === 'string' ? body.imageId : room.imageId,
    pieceCount: ['24', '50', '80'].includes(String(body.pieceCount))
      ? (String(body.pieceCount) as LocalGameRoom['pieceCount'])
      : room.pieceCount,
    players,
    messages,
    pieces,
    progress:
      typeof body.progress === 'number' && Number.isFinite(body.progress)
        ? Math.max(0, Math.min(100, body.progress))
        : room.progress,
    startedAt:
      body.startedAt === null
        ? undefined
        : typeof body.startedAt === 'string'
          ? body.startedAt
          : room.startedAt,
    completedAt:
      body.completedAt === null
        ? undefined
        : typeof body.completedAt === 'string'
          ? body.completedAt
          : room.completedAt,
    movingPieceId: typeof body.movingPieceId === 'string' ? body.movingPieceId : undefined,
    movingBy: typeof body.movingBy === 'string' ? body.movingBy : undefined,
    movingAt: typeof body.movingAt === 'string' ? body.movingAt : undefined,
    revision:
      typeof body.revision === 'number' && Number.isFinite(body.revision)
        ? Math.max(room.revision, body.revision)
        : room.revision,
    updatedAt: nextUpdatedAt(room.updatedAt),
  }

  rooms.set(room.code, updated)
  return Response.json({ doc: updated })
}

/**
 * Applies one player action to the in-memory room used by local development.
 * The same reducer runs for Payload-backed rooms.
 */
export async function applyLocalRoomAction(request: Request, id: string, action: unknown) {
  const room = [...rooms.values()].find((candidate) => candidate.id === id)
  if (!room || !hasRoomCode(request, room.code)) {
    return errorResponse('Room not found. Check the room code and try again.', 404)
  }
  if (!isRoomAction(action)) {
    return errorResponse('That room action is not supported.', 400)
  }

  try {
    const updated = applyRoomAction(room as unknown as RoomState, action)
    const saved: LocalGameRoom = {
      ...(updated as unknown as LocalGameRoom),
      id: room.id,
      code: room.code,
      createdAt: room.createdAt,
      updatedAt: new Date().toISOString(),
    }
    rooms.set(saved.code, saved)
    return Response.json({ doc: saved })
  } catch (error) {
    if (error instanceof RoomActionError) return errorResponse(error.message, error.status)
    return errorResponse('Could not update the room.', 500)
  }
}
