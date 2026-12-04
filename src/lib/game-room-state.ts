/**
 * Shared multiplayer room model and reducer.
 *
 * Both the browser and the API routes use this module, so every mutation
 * (join, move, settle, chat, restart, ...) is applied to the same room state
 * on the server instead of trusting a full room snapshot sent by a client.
 * That keeps two players from overwriting each other's pieces, players and
 * messages with stale data.
 */

export const PLAYER_COLORS = ['coral', 'violet', 'aqua', 'sun', 'leaf', 'rose'] as const
export type RoomPlayerColor = (typeof PLAYER_COLORS)[number]

export const ROOM_MAX_PLAYERS = 8
export const BOARD_WIDTH = 900
export const BOARD_HEIGHT = 600
export const ONLINE_WINDOW_MS = 25_000

export type MultiplayerPieceCount = 24 | 50 | 80
export const MULTI_GRIDS: Record<MultiplayerPieceCount, { cols: number; rows: number }> = {
  24: { cols: 6, rows: 4 },
  50: { cols: 10, rows: 5 },
  80: { cols: 10, rows: 8 },
}

export type RoomStatus = 'lobby' | 'playing' | 'completed'

export type RoomPlayer = {
  playerId: string
  name: string
  color: RoomPlayerColor
  score: number
  moves: number
  connected: boolean
  lastSeen: string
}

export type RoomPiece = {
  id: number
  row: number
  col: number
  x: number
  y: number
  group: number
  placed?: boolean
  locked?: boolean
}

export type RoomMessage = {
  id?: string
  playerId: string
  name: string
  text: string
  createdAt: string
}

export type RoomState = {
  id: string
  code: string
  mode?: 'solo' | 'multi'
  imageId?: string
  pieceCount?: MultiplayerPieceCount | `${MultiplayerPieceCount}`
  status: RoomStatus
  level: number
  hostId: string
  players: RoomPlayer[]
  messages: RoomMessage[]
  pieces: RoomPiece[]
  progress: number
  startedAt?: string | null
  completedAt?: string | null
  movingPieceId?: string | null
  movingBy?: string | null
  movingAt?: string | null
  revision?: number
  createdAt?: string
  updatedAt?: string
}

export type RoomAction =
  | { type: 'join'; playerId: string; name: string }
  | { type: 'leave'; playerId: string }
  | { type: 'heartbeat'; playerId: string; name?: string }
  | { type: 'start'; playerId: string }
  | {
      type: 'move'
      playerId: string
      group: number
      anchorId: number
      x: number
      y: number
      startedAt?: string | null
    }
  | {
      type: 'settle'
      playerId: string
      startedAt?: string | null
      pieces: Array<{ id: number; x: number; y: number; group: number; placed?: boolean }>
    }
  | { type: 'chat'; playerId: string; text: string }
  | { type: 'restart'; playerId: string }
  | { type: 'keep-playing'; playerId: string }

export class RoomActionError extends Error {
  status: number

  constructor(message: string, status = 400) {
    super(message)
    this.name = 'RoomActionError'
    this.status = status
  }
}

export function multiGridFor(pieceCount?: string | number | null) {
  const count = Number(pieceCount)
  return MULTI_GRIDS[count as MultiplayerPieceCount] || MULTI_GRIDS[24]
}

export function createPuzzlePieces({ cols, rows }: { cols: number; rows: number }): RoomPiece[] {
  const width = BOARD_WIDTH / cols
  const height = BOARD_HEIGHT / rows

  return Array.from({ length: cols * rows }, (_, id) => {
    const row = Math.floor(id / cols)
    const col = id % cols
    return {
      id,
      row,
      col,
      x: 26 + Math.random() * Math.max(20, BOARD_WIDTH - width - 52),
      y: 26 + Math.random() * Math.max(20, BOARD_HEIGHT - height - 52),
      group: id,
      placed: false,
    }
  })
}

export function isPiecePlaced(piece: Pick<RoomPiece, 'placed' | 'locked'>) {
  return piece.placed ?? piece.locked ?? false
}

export function roomProgress(pieces: RoomPiece[]) {
  if (pieces.length === 0) return 0
  return Math.round((pieces.filter(isPiecePlaced).length / pieces.length) * 100)
}

export function isPlayerOnline(
  player: Pick<RoomPlayer, 'connected' | 'lastSeen'>,
  now = Date.now(),
) {
  if (!player.connected) return false
  const lastSeen = new Date(player.lastSeen).getTime()
  return Number.isFinite(lastSeen) && now - lastSeen < ONLINE_WINDOW_MS
}

export function roomRevision(room: Pick<RoomState, 'revision'> | null | undefined) {
  return typeof room?.revision === 'number' ? room.revision : 0
}

function cleanName(value: unknown) {
  if (typeof value !== 'string') throw new RoomActionError('A player name is required.', 400)
  const name = value.trim().slice(0, 24)
  if (!name) throw new RoomActionError('A player name is required.', 400)
  return name
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function requirePlayer(room: RoomState, playerId: unknown) {
  if (typeof playerId !== 'string' || !playerId) {
    throw new RoomActionError('A player is required for this action.', 400)
  }
  const player = room.players.find((candidate) => candidate.playerId === playerId)
  if (!player) {
    throw new RoomActionError('You are no longer part of this room. Rejoin to continue.', 403)
  }
  return player
}

function assertPuzzleSession(room: RoomState, startedAt: string | null | undefined) {
  if (startedAt === undefined) return
  const serverTime = room.startedAt ? new Date(room.startedAt).getTime() : null
  const clientTime = startedAt ? new Date(startedAt).getTime() : null
  if (serverTime === clientTime) return
  if (serverTime !== null && clientTime !== null && Math.abs(serverTime - clientTime) < 1000) {
    return
  }
  throw new RoomActionError('The puzzle changed while you were moving. Refreshing the board.', 409)
}

function touchPlayer(player: RoomPlayer, nowIso: string, extra?: Partial<RoomPlayer>): RoomPlayer {
  return { ...player, ...extra, connected: true, lastSeen: nowIso }
}

function nextRoom(room: RoomState, changes: Partial<RoomState>, nowIso: string): RoomState {
  return {
    ...room,
    ...changes,
    revision: roomRevision(room) + 1,
    updatedAt: nowIso,
  }
}

export function applyRoomAction(room: RoomState, action: RoomAction, now = Date.now()): RoomState {
  const nowIso = new Date(now).toISOString()

  switch (action.type) {
    case 'join': {
      const name = cleanName(action.name)
      if (typeof action.playerId !== 'string' || !action.playerId) {
        throw new RoomActionError('A player id is required.', 400)
      }

      const existing = room.players.find((player) => player.playerId === action.playerId)
      if (existing) {
        return nextRoom(
          room,
          {
            players: room.players.map((player) =>
              player.playerId === action.playerId ? touchPlayer(player, nowIso, { name }) : player,
            ),
          },
          nowIso,
        )
      }

      // Lobbies drop players whose presence expired, so ghosts cannot fill a room.
      const cutoff = now - ONLINE_WINDOW_MS * 2
      const basePlayers =
        room.status === 'lobby'
          ? room.players.filter(
              (player) =>
                player.connected || new Date(player.lastSeen).getTime() > cutoff,
            )
          : room.players

      if (basePlayers.length >= ROOM_MAX_PLAYERS) {
        throw new RoomActionError('This room is already full.', 409)
      }

      const usedColors = new Set(basePlayers.map((player) => player.color))
      const color =
        PLAYER_COLORS.find((candidate) => !usedColors.has(candidate)) ||
        PLAYER_COLORS[basePlayers.length % PLAYER_COLORS.length]

      const player: RoomPlayer = {
        playerId: action.playerId,
        name,
        color,
        score: 0,
        moves: 0,
        connected: true,
        lastSeen: nowIso,
      }

      return nextRoom(room, { players: [...basePlayers, player] }, nowIso)
    }

    case 'leave': {
      if (typeof action.playerId !== 'string') return room
      const remaining = room.players.filter((player) => player.playerId !== action.playerId)
      if (remaining.length === room.players.length) return room

      const nextPlayers =
        room.status === 'lobby'
          ? remaining.length > 0
            ? remaining
            : room.players.map((player) =>
                player.playerId === action.playerId
                  ? { ...player, connected: false, lastSeen: nowIso }
                  : player,
              )
          : room.players.map((player) =>
              player.playerId === action.playerId
                ? { ...player, connected: false, lastSeen: nowIso }
                : player,
            )

      let hostId = room.hostId
      if (room.hostId === action.playerId) {
        const successor = remaining.find((player) => player.connected) || remaining[0]
        hostId = successor?.playerId || room.hostId
      }

      return nextRoom(room, { players: nextPlayers, hostId }, nowIso)
    }

    case 'heartbeat': {
      if (typeof action.playerId !== 'string') return room
      const player = room.players.find((candidate) => candidate.playerId === action.playerId)
      if (!player) return room
      const name = typeof action.name === 'string' ? action.name.trim().slice(0, 24) : player.name
      return nextRoom(
        room,
        {
          players: room.players.map((candidate) =>
            candidate.playerId === action.playerId
              ? touchPlayer(candidate, nowIso, name ? { name } : undefined)
              : candidate,
          ),
        },
        nowIso,
      )
    }

    case 'start': {
      const player = requirePlayer(room, action.playerId)
      if (room.hostId !== player.playerId) {
        throw new RoomActionError('Only the host can start the puzzle.', 403)
      }
      if (room.players.length === 0) {
        throw new RoomActionError('Invite at least one player before starting.', 400)
      }

      const grid = multiGridFor(room.pieceCount)
      return nextRoom(
        room,
        {
          status: 'playing',
          startedAt: nowIso,
          completedAt: null,
          pieces: createPuzzlePieces(grid),
          progress: 0,
          movingPieceId: null,
          movingBy: null,
          movingAt: null,
          players: room.players.map((candidate) => ({ ...candidate, score: 0, moves: 0 })),
        },
        nowIso,
      )
    }

    case 'move': {
      const player = requirePlayer(room, action.playerId)
      if (room.status !== 'playing') return room
      assertPuzzleSession(room, action.startedAt)
      if (!isFiniteNumber(action.group) || !isFiniteNumber(action.anchorId)) return room
      if (!isFiniteNumber(action.x) || !isFiniteNumber(action.y)) return room

      const anchor = room.pieces.find((piece) => piece.id === action.anchorId)
      if (!anchor || anchor.group !== action.group) return room

      const dx = action.x - anchor.x
      const dy = action.y - anchor.y
      if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return room

      const pieces = room.pieces.map((piece) =>
        piece.group === action.group
          ? { ...piece, x: piece.x + dx, y: piece.y + dy }
          : piece,
      )

      return nextRoom(
        room,
        {
          pieces,
          movingPieceId: String(action.anchorId),
          movingBy: player.name,
          movingAt: nowIso,
        },
        nowIso,
      )
    }

    case 'settle': {
      const player = requirePlayer(room, action.playerId)
      assertPuzzleSession(room, action.startedAt)
      if (!Array.isArray(action.pieces)) {
        throw new RoomActionError('The piece update is invalid.', 400)
      }

      const updates = new Map<number, { x: number; y: number; group: number; placed?: boolean }>()
      for (const update of action.pieces) {
        if (
          !update ||
          !isFiniteNumber(update.id) ||
          !isFiniteNumber(update.x) ||
          !isFiniteNumber(update.y) ||
          !isFiniteNumber(update.group)
        ) {
          throw new RoomActionError('The piece update is invalid.', 400)
        }
        updates.set(update.id, {
          x: update.x,
          y: update.y,
          group: update.group,
          placed: Boolean(update.placed),
        })
      }

      const beforePlaced = room.pieces.filter(isPiecePlaced).length
      const pieces = room.pieces.map((piece) => {
        const update = updates.get(piece.id)
        if (!update) return piece
        return {
          ...piece,
          x: update.x,
          y: update.y,
          group: update.group,
          placed: update.placed ?? false,
          locked: false,
        }
      })
      const placedCount = pieces.filter(isPiecePlaced).length
      const newlyPlaced = Math.max(0, placedCount - beforePlaced)
      const complete = placedCount === pieces.length && pieces.length > 0

      return nextRoom(
        room,
        {
          pieces,
          progress: roomProgress(pieces),
          status: complete ? 'completed' : room.status,
          completedAt: complete ? nowIso : room.completedAt,
          movingPieceId: null,
          movingBy: null,
          movingAt: null,
          players: room.players.map((candidate) =>
            candidate.playerId === player.playerId
              ? {
                  ...candidate,
                  score: candidate.score + newlyPlaced,
                  moves: Math.max(0, candidate.moves || 0) + 1,
                  connected: true,
                  lastSeen: nowIso,
                }
              : candidate,
          ),
        },
        nowIso,
      )
    }

    case 'chat': {
      const player = requirePlayer(room, action.playerId)
      const text = typeof action.text === 'string' ? action.text.trim().slice(0, 240) : ''
      if (!text) throw new RoomActionError('Write a message before sending.', 400)

      return nextRoom(
        room,
        {
          messages: [
            ...room.messages.slice(-(100 - 1)),
            { playerId: player.playerId, name: player.name, text, createdAt: nowIso },
          ],
        },
        nowIso,
      )
    }

    case 'restart': {
      const player = requirePlayer(room, action.playerId)
      if (room.status !== 'completed' && room.hostId !== player.playerId) {
        throw new RoomActionError('Only the host can restart a puzzle in progress.', 403)
      }
      const grid = multiGridFor(room.pieceCount)
      return nextRoom(
        room,
        {
          status: 'playing',
          startedAt: nowIso,
          completedAt: null,
          pieces: createPuzzlePieces(grid),
          progress: 0,
          movingPieceId: null,
          movingBy: null,
          movingAt: null,
          players: room.players.map((candidate) => ({
            ...candidate,
            score: 0,
            moves: 0,
          })),
        },
        nowIso,
      )
    }

    case 'keep-playing': {
      requirePlayer(room, action.playerId)
      return nextRoom(room, { status: 'playing', completedAt: null }, nowIso)
    }

    default:
      throw new RoomActionError('That room action is not supported.', 400)
  }
}

export function isRoomAction(value: unknown): value is RoomAction {
  if (!value || typeof value !== 'object') return false
  const type = (value as { type?: unknown }).type
  return (
    type === 'join' ||
    type === 'leave' ||
    type === 'heartbeat' ||
    type === 'start' ||
    type === 'move' ||
    type === 'settle' ||
    type === 'chat' ||
    type === 'restart' ||
    type === 'keep-playing'
  )
}
