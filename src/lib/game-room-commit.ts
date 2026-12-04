import { applyRoomAction, RoomActionError, type RoomAction, type RoomState } from './game-room-state'

/**
 * A durable store that can atomically claim a room revision.
 *
 * `claimRevision` must guarantee that only one caller can claim a given
 * `<roomId, revision>` pair, even across separate serverless instances.
 * Payload implements it with a unique key; tests implement it with a Map.
 */
export type RoomCommitStore = {
  readRoom: (id: string) => Promise<RoomState | null>
  writeRoom: (room: RoomState) => Promise<RoomState>
  claimRevision: (roomId: string, revision: number) => Promise<'claimed' | 'busy' | 'failed'>
  releaseRevision: (roomId: string, revision: number) => Promise<void>
  prune?: (roomId: string, revision: number) => void
}

export type RoomCommitResult =
  | { ok: true; room: RoomState }
  | { ok: false; status: number; message: string }

export class RoomCommitStoreError extends Error {
  status: number

  constructor(message: string, status = 503) {
    super(message)
    this.name = 'RoomCommitStoreError'
    this.status = status
  }
}

const ACTION_ATTEMPTS = 12

function sleep(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms)
  })
}

/**
 * Applies one action to the latest room state, serialized by revision claims.
 *
 * A caller may only write revision N + 1 after claiming it. Because the next
 * revision can only be claimed once the room actually shows N + 1, two writers
 * can never patch the same revision (or a stale one) on top of each other.
 * Losing callers re-read the room and retry, so concurrent moves/joins/chats
 * merge instead of overwriting.
 */
export async function applyActionSerialized(
  store: RoomCommitStore,
  id: string,
  action: RoomAction,
): Promise<RoomCommitResult> {
  for (let attempt = 0; attempt < ACTION_ATTEMPTS; attempt += 1) {
    let current: RoomState | null
    try {
      current = await store.readRoom(id)
    } catch (error) {
      if (error instanceof RoomCommitStoreError) {
        return { ok: false, status: error.status, message: error.message }
      }
      return { ok: false, status: 503, message: 'Could not read the room. Please try again.' }
    }

    if (!current || !Array.isArray(current.players) || !Array.isArray(current.pieces)) {
      return {
        ok: false,
        status: 404,
        message: 'Room not found. Check the room code and try again.',
      }
    }

    let updated: RoomState
    try {
      updated = applyRoomAction(current, action)
    } catch (error) {
      if (error instanceof RoomActionError) {
        return { ok: false, status: error.status, message: error.message }
      }
      return { ok: false, status: 500, message: 'Could not update the room.' }
    }

    const nextRevision = updated.revision ?? 0
    if (updated === current || nextRevision <= (current.revision ?? 0)) {
      return { ok: true, room: current }
    }

    const claim = await store.claimRevision(id, nextRevision)
    if (claim === 'failed') {
      return { ok: false, status: 503, message: 'Could not sync the room. Please try again.' }
    }
    if (claim === 'busy') {
      // Another instance owns this revision and is writing it right now.
      // Re-read the room and try to apply on top of its result.
      await sleep(50 + Math.random() * 100)
      continue
    }

    try {
      const saved = await store.writeRoom(updated)
      store.prune?.(id, nextRevision)
      return { ok: true, room: saved }
    } catch (error) {
      await store.releaseRevision(id, nextRevision).catch(() => undefined)
      if (error instanceof RoomCommitStoreError) {
        return { ok: false, status: error.status, message: error.message }
      }
      return { ok: false, status: 503, message: 'Could not save the room.' }
    }
  }

  return { ok: false, status: 503, message: 'The room is busy. Please try again in a moment.' }
}
