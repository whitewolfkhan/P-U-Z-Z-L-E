'use client'

import Image from 'next/image'
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { isPlayerOnline, type RoomAction } from '@/lib/game-room-state'

type PlayerColor = 'coral' | 'violet' | 'aqua' | 'sun' | 'leaf' | 'rose'

type Player = {
  id?: string
  playerId: string
  name: string
  color: PlayerColor
  score: number
  moves?: number
  connected: boolean
  lastSeen: string
}

type ChatMessage = {
  id?: string
  playerId: string
  name: string
  text: string
  createdAt: string
}

type Piece = {
  id: number
  row: number
  col: number
  x: number
  y: number
  group: number
  placed?: boolean
  locked?: boolean
}

type Room = {
  id: string
  code: string
  mode?: 'solo' | 'multi'
  imageId?: string
  pieceCount?: '24' | '50' | '80'
  status: 'lobby' | 'playing' | 'completed'
  level: number
  hostId: string
  players: Player[]
  messages?: ChatMessage[]
  pieces: Piece[]
  progress: number
  startedAt?: string
  completedAt?: string
  movingPieceId?: string
  movingBy?: string
  movingAt?: string
  revision?: number
  updatedAt?: string
}

type Screen = 'home' | 'lobby' | 'game'

const LEVELS = [
  { level: 1, cols: 3, rows: 2, label: 'First Steps' },
  { level: 2, cols: 4, rows: 3, label: 'Sunny Shore' },
  { level: 3, cols: 5, rows: 4, label: 'Little Voyage' },
  { level: 4, cols: 6, rows: 4, label: 'Garden Path' },
  { level: 5, cols: 6, rows: 5, label: 'Village Glow' },
  { level: 6, cols: 7, rows: 5, label: 'Ocean Dream' },
  { level: 7, cols: 8, rows: 5, label: 'Golden Harbor' },
  { level: 8, cols: 7, rows: 6, label: 'Castle Trail' },
  { level: 9, cols: 8, rows: 6, label: 'Moonlit Garden' },
  { level: 10, cols: 9, rows: 6, label: 'City Lights' },
  { level: 11, cols: 8, rows: 7, label: 'Wild Crossing' },
  { level: 12, cols: 10, rows: 6, label: 'Desert Journey' },
  { level: 13, cols: 9, rows: 7, label: 'Dragon Academy' },
  { level: 14, cols: 8, rows: 8, label: 'Neon Festival' },
  { level: 15, cols: 10, rows: 7, label: 'Rocket Valley' },
  { level: 16, cols: 9, rows: 8, label: 'Spring Town' },
  { level: 17, cols: 11, rows: 7, label: 'Flower Kingdom' },
  { level: 18, cols: 10, rows: 8, label: 'Skyway' },
  { level: 19, cols: 11, rows: 8, label: 'Mountain Express' },
  { level: 20, cols: 12, rows: 8, label: 'Grand Masterpiece' },
  { level: 21, cols: 12, rows: 9, label: 'Rainlight Market' },
  { level: 22, cols: 13, rows: 9, label: 'Aurora Observatory' },
  { level: 23, cols: 12, rows: 10, label: 'Cliffside Library' },
  { level: 24, cols: 14, rows: 9, label: 'Coral Expedition' },
  { level: 25, cols: 13, rows: 10, label: 'Harvest Festival' },
  { level: 26, cols: 14, rows: 10, label: 'Sky Garden Academy' },
] as const

type MultiplayerPieceCount = 24 | 50 | 80
const MULTI_GRIDS: Record<MultiplayerPieceCount, { cols: number; rows: number }> = {
  24: { cols: 6, rows: 4 },
  50: { cols: 10, rows: 5 },
  80: { cols: 10, rows: 8 },
}
const ARTWORKS = [
  {
    id: 'coast',
    title: 'Coastal Dream',
    category: 'Landscapes',
    src: '/images/coastal-puzzle.jpg',
  },
  {
    id: 'art-02',
    title: 'Sakura Harbor',
    category: 'Anime scenarios',
    src: '/images/puzzles/art-02.jpg',
  },
  {
    id: 'art-03',
    title: 'Enchanted Forest Village',
    category: 'Nature',
    src: '/images/puzzles/art-03.jpg',
  },
  {
    id: 'art-04',
    title: 'Alpine Festival',
    category: 'Landscapes',
    src: '/images/puzzles/art-04.jpg',
  },
  {
    id: 'art-05',
    title: 'Pastel Future City',
    category: 'Anime scenarios',
    src: '/images/puzzles/art-05.jpg',
  },
  {
    id: 'art-06',
    title: 'Canal City Sunset',
    category: 'Cities',
    src: '/images/puzzles/art-06.jpg',
  },
  {
    id: 'art-07',
    title: 'Moon Garden Colony',
    category: 'Space',
    src: '/images/puzzles/art-07.jpg',
  },
  {
    id: 'art-08',
    title: 'Castle Valley',
    category: 'Buildings',
    src: '/images/puzzles/art-08.jpg',
  },
  {
    id: 'art-09',
    title: 'Sunflower Road Trip',
    category: 'Flowers',
    src: '/images/puzzles/art-09.jpg',
  },
  {
    id: 'art-10',
    title: 'Tropical Whale Bay',
    category: 'Animals',
    src: '/images/puzzles/art-10.jpg',
  },
  {
    id: 'art-11',
    title: 'Cedar Shrine Express',
    category: 'Nature',
    src: '/images/puzzles/art-11.jpg',
  },
  {
    id: 'art-12',
    title: 'Desert Oasis Journey',
    category: 'Landscapes',
    src: '/images/puzzles/art-12.jpg',
  },
  {
    id: 'art-13',
    title: 'Dragon Academy',
    category: 'Cartoon characters',
    src: '/images/puzzles/art-13.jpg',
  },
  {
    id: 'art-14',
    title: 'Neon River Festival',
    category: 'Cities',
    src: '/images/puzzles/art-14.jpg',
  },
  {
    id: 'art-15',
    title: 'Rocket Valley',
    category: 'Space',
    src: '/images/puzzles/art-15.jpg',
  },
  {
    id: 'art-16',
    title: 'Spring Hill Town',
    category: 'Buildings',
    src: '/images/puzzles/art-16.jpg',
  },
  {
    id: 'art-17',
    title: 'Flower Garden Kingdom',
    category: 'Flowers',
    src: '/images/puzzles/art-17.jpg',
  },
  {
    id: 'art-18',
    title: 'Sky Island Airport',
    category: 'Vehicles',
    src: '/images/puzzles/art-18.jpg',
  },
  {
    id: 'art-19',
    title: 'Autumn Mountain Express',
    category: 'Vehicles',
    src: '/images/puzzles/art-19.jpg',
  },
  {
    id: 'art-20',
    title: 'Underwater Glass City',
    category: 'Anime scenarios',
    src: '/images/puzzles/art-20.jpg',
  },
  {
    id: 'art-21',
    title: 'Rainlight Floating Market',
    category: 'Anime scenarios',
    src: '/images/puzzles/art-21.jpg',
  },
  {
    id: 'art-22',
    title: 'Aurora Observatory Village',
    category: 'Landscapes',
    src: '/images/puzzles/art-22.jpg',
  },
  {
    id: 'art-23',
    title: 'Cliffside Library City',
    category: 'Buildings',
    src: '/images/puzzles/art-23.jpg',
  },
  {
    id: 'art-24',
    title: 'Coral Research Bay',
    category: 'Animals',
    src: '/images/puzzles/art-24.jpg',
  },
  {
    id: 'art-25',
    title: 'Windmill Harvest Festival',
    category: 'Flowers',
    src: '/images/puzzles/art-25.jpg',
  },
  {
    id: 'art-26',
    title: 'Sky Garden Academy',
    category: 'Nature',
    src: '/images/puzzles/art-26.jpg',
  },
] as const
const CATEGORIES = [
  'All',
  'Animals',
  'Nature',
  'Landscapes',
  'Cartoon characters',
  'Anime scenarios',
  'Cities',
  'Space',
  'Buildings',
  'Flowers',
  'Vehicles',
] as const
const SOLO_LEVEL_IMAGES = [
  'art-02',
  'art-03',
  'art-04',
  'art-05',
  'art-06',
  'art-07',
  'art-08',
  'art-09',
  'art-10',
  'art-11',
  'art-12',
  'art-13',
  'art-14',
  'art-15',
  'art-16',
  'art-17',
  'art-18',
  'art-19',
  'art-20',
  'coast',
  'art-21',
  'art-22',
  'art-23',
  'art-24',
  'art-25',
  'art-26',
] as const

const COLORS: PlayerColor[] = ['coral', 'violet', 'aqua', 'sun', 'leaf', 'rose']
const COLOR_HEX: Record<PlayerColor, string> = {
  coral: '#ff6b61',
  violet: '#7c5cff',
  aqua: '#19b9b0',
  sun: '#f7b928',
  leaf: '#70b84f',
  rose: '#ed67a5',
}
const BOARD_WIDTH = 900
const BOARD_HEIGHT = 600

function Icon({
  name,
  className = 'h-5 w-5',
}: {
  name: 'users' | 'clock' | 'hint' | 'restart' | 'copy' | 'arrow' | 'lock' | 'expand' | 'chat'
  className?: string
}) {
  const paths = {
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    hint: (
      <>
        <path d="M9 18h6M10 22h4" />
        <path d="M8.2 14.5A7 7 0 1 1 15.8 14.5C14.7 15.4 14 16.3 14 18h-4c0-1.7-.7-2.6-1.8-3.5Z" />
      </>
    ),
    restart: (
      <>
        <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
        <path d="M3 3v5h5" />
      </>
    ),
    copy: (
      <>
        <rect x="8" y="8" width="12" height="12" rx="2" />
        <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
      </>
    ),
    arrow: <path d="m9 18 6-6-6-6" />,
    lock: (
      <>
        <rect x="5" y="10" width="14" height="11" rx="3" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      </>
    ),
    expand: (
      <>
        <path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5" />
        <path d="m3 8 5-5m13 5-5-5M3 16l5 5m13-5-5 5" />
      </>
    ),
    chat: (
      <>
        <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z" />
        <path d="M8 9h8M8 13h5" />
      </>
    ),
  }

  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  )
}

function randomCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from(
    { length: 6 },
    () => alphabet[Math.floor(Math.random() * alphabet.length)],
  ).join('')
}

function playerId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

const ROOM_SESSION_KEY = 'puzzly-room-session'

type RoomSession = {
  playerId: string
  name: string
  code: string
}

function readRoomSession(): RoomSession | null {
  try {
    const raw = window.sessionStorage.getItem(ROOM_SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<RoomSession>
    if (
      typeof parsed.playerId === 'string' &&
      typeof parsed.name === 'string' &&
      typeof parsed.code === 'string'
    ) {
      return { playerId: parsed.playerId, name: parsed.name, code: parsed.code }
    }
    return null
  } catch {
    return null
  }
}

function writeRoomSession(session: RoomSession | null) {
  try {
    if (session) window.sessionStorage.setItem(ROOM_SESSION_KEY, JSON.stringify(session))
    else window.sessionStorage.removeItem(ROOM_SESSION_KEY)
  } catch {
    // Session storage can be unavailable in private modes; the game still works.
  }
}

function toRoom(value: unknown): Room {
  const room = value as Room
  return {
    ...room,
    id: String(room.id),
    revision: typeof room.revision === 'number' ? room.revision : 0,
  }
}

function levelConfig(level: number) {
  return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, level - 1))]
}

function createPieces({ cols, rows }: { cols: number; rows: number }): Piece[] {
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

function puzzleConfig(room: Room) {
  return room.mode === 'multi'
    ? MULTI_GRIDS[Number(room.pieceCount || 24) as MultiplayerPieceCount]
    : levelConfig(room.level)
}

function artworkFor(imageId?: string) {
  return ARTWORKS.find((artwork) => artwork.id === imageId) || ARTWORKS[0]
}

function isPiecePlaced(piece: Piece) {
  return piece.placed ?? piece.locked ?? false
}

function soloArtwork(level: number) {
  return artworkFor(
    SOLO_LEVEL_IMAGES[Math.max(0, Math.min(SOLO_LEVEL_IMAGES.length - 1, level - 1))],
  )
}

function edgeValue(row: number, col: number, axis: number) {
  const hash = (row * 41 + col * 23 + axis * 17 + 11) % 2
  return hash === 0 ? 1 : -1
}

function pieceEdges(row: number, col: number, rows: number, cols: number) {
  return {
    top: row === 0 ? 0 : -edgeValue(row - 1, col, 1),
    right: col === cols - 1 ? 0 : edgeValue(row, col, 0),
    bottom: row === rows - 1 ? 0 : edgeValue(row, col, 1),
    left: col === 0 ? 0 : -edgeValue(row, col - 1, 0),
  }
}

function piecePath(width: number, height: number, edges: ReturnType<typeof pieceEdges>) {
  const tx = Math.min(width, height) * 0.18
  const tab = Math.min(width, height) * 0.18
  const topY = -edges.top * tab
  const rightX = width + edges.right * tab
  const bottomY = height + edges.bottom * tab
  const leftX = -edges.left * tab

  return [
    `M 0 0`,
    `L ${width * 0.34} 0`,
    edges.top
      ? `C ${width * 0.37} 0 ${width * 0.37} ${topY} ${width * 0.5} ${topY} C ${width * 0.63} ${topY} ${width * 0.63} 0 ${width * 0.66} 0`
      : `L ${width * 0.66} 0`,
    `L ${width} 0`,
    `L ${width} ${height * 0.34}`,
    edges.right
      ? `C ${width} ${height * 0.37} ${rightX} ${height * 0.37} ${rightX} ${height * 0.5} C ${rightX} ${height * 0.63} ${width} ${height * 0.63} ${width} ${height * 0.66}`
      : `L ${width} ${height * 0.66}`,
    `L ${width} ${height}`,
    `L ${width * 0.66} ${height}`,
    edges.bottom
      ? `C ${width * 0.63} ${height} ${width * 0.63} ${bottomY} ${width * 0.5} ${bottomY} C ${width * 0.37} ${bottomY} ${width * 0.37} ${height} ${width * 0.34} ${height}`
      : `L ${width * 0.34} ${height}`,
    `L 0 ${height}`,
    `L 0 ${height * 0.66}`,
    edges.left
      ? `C 0 ${height * 0.63} ${leftX} ${height * 0.63} ${leftX} ${height * 0.5} C ${leftX} ${height * 0.37} 0 ${height * 0.37} 0 ${height * 0.34}`
      : `L 0 ${height * 0.34}`,
    'Z',
  ].join(' ')
}

function formatTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
  return `${String(minutes).padStart(2, '0')}:${String(totalSeconds % 60).padStart(2, '0')}`
}

async function responseData(response: Response) {
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    const message =
      data?.errors?.[0]?.message || data?.message || 'Something went wrong. Please try again.'
    throw new Error(message)
  }
  return data
}

function mergeRoomPresence(current: Room, incoming: Room): Room | null {
  const nextPlayers = incoming.players || []
  const nextMessages = incoming.messages || []
  const changed =
    JSON.stringify(nextPlayers) !== JSON.stringify(current.players) ||
    JSON.stringify(nextMessages) !== JSON.stringify(current.messages || []) ||
    incoming.hostId !== current.hostId ||
    (incoming.movingBy || '') !== (current.movingBy || '') ||
    (incoming.movingAt || '') !== (current.movingAt || '')
  if (!changed) return null
  return {
    ...current,
    players: nextPlayers,
    messages: nextMessages,
    hostId: incoming.hostId,
    movingBy: incoming.movingBy,
    movingPieceId: incoming.movingPieceId,
    movingAt: incoming.movingAt,
  }
}

export function PuzzleGame() {
  const [screen, setScreen] = useState<Screen>('home')
  const [room, setRoom] = useState<Room | null>(null)
  const [name, setName] = useState('')
  const [joinName, setJoinName] = useState('')
  const [joinCode, setJoinCode] = useState('')
  const [selectedLevel, setSelectedLevel] = useState(1)
  const [selectedImageId, setSelectedImageId] = useState<string>(ARTWORKS[0].id)
  const [selectedPieceCount, setSelectedPieceCount] = useState<MultiplayerPieceCount>(24)
  const [selectedCategory, setSelectedCategory] = useState<(typeof CATEGORIES)[number]>('All')
  const [unlockedLevel, setUnlockedLevel] = useState(1)
  const [me, setMe] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [showJoin, setShowJoin] = useState(false)
  const [copied, setCopied] = useState(false)
  const [hint, setHint] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showFullscreenPreview, setShowFullscreenPreview] = useState(false)
  const [showChat, setShowChat] = useState(false)
  const [chatMessage, setChatMessage] = useState('')
  const [enteringGame, setEnteringGame] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [dragging, setDragging] = useState<{
    pointerId: number
    group: number
    anchorId: number
    lastX: number
    lastY: number
    placedBefore: number[]
  } | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const boardShellRef = useRef<HTMLDivElement>(null)
  const latestRoomRef = useRef<Room | null>(null)
  const lastPushRef = useRef(0)
  const meRef = useRef('')
  const screenRef = useRef<Screen>('home')
  const draggingRef = useRef<{
    pointerId: number
    group: number
    anchorId: number
    lastX: number
    lastY: number
    placedBefore: number[]
  } | null>(null)
  const settlingRef = useRef(false)
  const pendingRoomRef = useRef<Room | null>(null)
  const actionQueueRef = useRef<Promise<void>>(Promise.resolve())

  const unlockThrough = useCallback((level: number) => {
    setUnlockedLevel((current) => {
      const stored = Number(localStorage.getItem('puzzly-unlocked') || 1)
      const next = Math.max(current, stored, level)
      localStorage.setItem('puzzly-unlocked', String(next))
      return next
    })
  }, [])

  const commitRoom = useCallback((next: Room | null) => {
    if (!next) return
    const current = latestRoomRef.current
    const revision = typeof next.revision === 'number' ? next.revision : 0
    if (current && revision < (current.revision ?? 0)) return
    const normalized = revision === next.revision ? next : { ...next, revision }
    latestRoomRef.current = normalized
    setRoom(normalized)
  }, [])

  const applyIncomingRoom = useCallback(
    (incoming: Room) => {
      commitRoom(incoming)
      if (incoming.status === 'lobby' && screenRef.current !== 'lobby') {
        setScreen('lobby')
        screenRef.current = 'lobby'
      }
      if (incoming.status !== 'lobby' && screenRef.current === 'lobby') {
        setEnteringGame(true)
        setScreen('game')
        screenRef.current = 'game'
        window.setTimeout(() => setEnteringGame(false), 1800)
      }
    },
    [commitRoom],
  )

  /**
   * Sends a single mutation to the server. The server applies it to the latest
   * room state, so an action can never erase another player's changes.
   */
  const sendAction = useCallback(
    (
      action: RoomAction,
      options: { apply?: boolean; quiet?: boolean } = {},
    ): Promise<Room | null> => {
      const { apply = true, quiet = false } = options
      const current = latestRoomRef.current
      if (!current || current.mode === 'solo') return Promise.resolve(null)
      if (!quiet) setError('')

      const request = actionQueueRef.current.then(async () => {
        const response = await fetch(`/api/game-rooms/${current.id}/actions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-room-code': current.code,
          },
          body: JSON.stringify(action),
        })
        const data = await responseData(response)
        const saved = toRoom(data.doc || data)
        const target = latestRoomRef.current
        if (apply && !draggingRef.current && target && target.id === saved.id) commitRoom(saved)
        return saved
      })

      const tracked = request.catch((actionError: unknown) => {
        if (!quiet)
          setError(
            actionError instanceof Error ? actionError.message : 'Could not sync the room.',
          )
        return null
      })

      actionQueueRef.current = tracked.then(
        () => undefined,
        () => undefined,
      )

      return tracked
    },
    [commitRoom],
  )

  useEffect(() => {
    setUnlockedLevel(Number(localStorage.getItem('puzzly-unlocked') || 1))
    const url = new URL(window.location.href)
    const roomParam = url.searchParams.get('room')?.trim().toUpperCase().slice(0, 6)
    if (!roomParam) return
    setJoinCode(roomParam)
    const session = readRoomSession()
    if (session && session.code === roomParam) {
      setJoinName(session.name)
      void enterRoom(roomParam, session.name, session.playerId).then((joined) => {
        if (!joined) setShowJoin(true)
      })
    } else {
      setShowJoin(true)
    }
    // The initial URL is read once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    if (process.env.NODE_ENV !== 'production') {
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) =>
          registrations
            .filter((registration) => registration.active?.scriptURL.endsWith('/sw.js'))
            .forEach((registration) => registration.unregister()),
        )
      return
    }
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Solo still works locally in browsers that block service-worker registration.
    })
  }, [])

  useEffect(() => {
    latestRoomRef.current = room
    screenRef.current = screen
    meRef.current = me
    if (room?.mode === 'solo') pendingRoomRef.current = null
  }, [room, screen, me])

  useEffect(() => {
    const handlePageHide = () => {
      const current = latestRoomRef.current
      const player = meRef.current
      if (!current || current.mode === 'solo' || !player) return
      try {
        void fetch(`/api/game-rooms/${current.id}/actions`, {
          method: 'POST',
          keepalive: true,
          headers: {
            'Content-Type': 'application/json',
            'x-room-code': current.code,
          },
          body: JSON.stringify({ type: 'leave', playerId: player }),
        })
      } catch {
        // Leaving is best-effort when the tab closes.
      }
    }

    window.addEventListener('pagehide', handlePageHide)
    return () => window.removeEventListener('pagehide', handlePageHide)
  }, [])

  useEffect(() => {
    if (!isFullscreen) return

    const previousOverflow = document.body.style.overflow
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (showFullscreenPreview) {
        setShowFullscreenPreview(false)
      } else {
        setIsFullscreen(false)
      }
    }

    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isFullscreen, showFullscreenPreview])

  useEffect(() => {
    if (!room || room.mode === 'solo' || screen === 'home') return

    const roomId = room.id
    const code = room.code
    let cancelled = false
    let tick = 0

    const poll = window.setInterval(async () => {
      tick += 1
      try {
        const response = await fetch(`/api/game-rooms/${roomId}`, {
          headers: { 'x-room-code': code },
          cache: 'no-store',
        })
        const data = await responseData(response)
        const incoming = toRoom(data.doc || data)
        if (cancelled) return

        const current = latestRoomRef.current
        if (!current) return

        const localRevision = current.revision ?? 0
        const incomingRevision = incoming.revision ?? 0

        if (incomingRevision > localRevision) {
          if (draggingRef.current || settlingRef.current) {
            pendingRoomRef.current = incoming
            const merged = mergeRoomPresence(current, incoming)
            if (merged) commitRoom(merged)
          } else {
            pendingRoomRef.current = null
            applyIncomingRoom(incoming)
          }
        } else {
          const merged = mergeRoomPresence(current, incoming)
          if (merged) commitRoom(merged)
        }

        if (tick % 8 === 0) {
          const latest = latestRoomRef.current
          const player = latest?.players.find(
            (candidate) => candidate.playerId === meRef.current,
          )
          if (player) {
            void sendAction(
              { type: 'heartbeat', playerId: player.playerId, name: player.name },
              { apply: false, quiet: true },
            )
          }
        }
      } catch {
        // A transient poll failure is retried on the next interval.
      }
    }, 1000)

    return () => {
      cancelled = true
      window.clearInterval(poll)
    }
  }, [applyIncomingRoom, commitRoom, room?.id, room?.mode, screen, sendAction])

  useEffect(() => {
    if (!room?.startedAt || room.status === 'lobby') {
      setSeconds(0)
      return
    }
    const tick = () => {
      const end = room.completedAt ? new Date(room.completedAt).getTime() : Date.now()
      setSeconds(Math.max(0, Math.floor((end - new Date(room.startedAt!).getTime()) / 1000)))
    }
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [room?.completedAt, room?.startedAt, room?.status])

  const createRoom = async () => {
    if (!name.trim()) {
      setError('Add your name so friends know who is playing.')
      return
    }
    setBusy(true)
    setError('')
    const id = playerId()
    const code = randomCode()
    const now = new Date().toISOString()
    const player: Player = {
      playerId: id,
      name: name.trim().slice(0, 24),
      color: COLORS[0],
      score: 0,
      moves: 0,
      connected: true,
      lastSeen: now,
    }
    try {
      const response = await fetch('/api/game-rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          status: 'lobby',
          mode: 'multi',
          imageId: selectedImageId,
          pieceCount: String(selectedPieceCount),
          level: 1,
          hostId: id,
          players: [player],
          messages: [],
          pieces: createPieces(MULTI_GRIDS[selectedPieceCount]),
          progress: 0,
          revision: 0,
        }),
      })
      const data = await responseData(response)
      const saved = toRoom(data.doc || data)
      setMe(id)
      meRef.current = id
      commitRoom(saved)
      writeRoomSession({ playerId: id, name: player.name, code: saved.code })
      setScreen('lobby')
      screenRef.current = 'lobby'
      setShowCreate(false)
      window.history.replaceState({}, '', `?room=${saved.code}`)
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : 'Could not create the room.')
    } finally {
      setBusy(false)
    }
  }

  const startSolo = () => {
    setEnteringGame(true)
    window.setTimeout(() => {
      const id = playerId()
      const player: Player = {
        playerId: id,
        name: 'You',
        color: 'coral',
        score: 0,
        moves: 0,
        connected: true,
        lastSeen: new Date().toISOString(),
      }
      setMe(id)
      meRef.current = id
      writeRoomSession(null)
      commitRoom({
        id: 'solo',
        code: 'SOLO',
        mode: 'solo',
        imageId: soloArtwork(selectedLevel).id,
        status: 'playing',
        level: selectedLevel,
        hostId: id,
        players: [player],
        pieces: createPieces(levelConfig(selectedLevel)),
        progress: 0,
        revision: 0,
        startedAt: new Date().toISOString(),
      })
      setScreen('game')
      screenRef.current = 'game'
      window.setTimeout(() => setEnteringGame(false), 1800)
    }, 120)
  }

  const enterRoom = useCallback(
    async (rawCode: string, playerName: string, existingId?: string) => {
      const code = rawCode.trim().toUpperCase()
      const displayName = playerName.trim().slice(0, 24)
      if (displayName.length === 0 || code.length !== 6) {
        setError('Enter your name and a valid six-character room code.')
        return false
      }

      setBusy(true)
      setError('')
      try {
        const lookup = await fetch(
          `/api/game-rooms?where[code][equals]=${encodeURIComponent(code)}&limit=1`,
          { headers: { 'x-room-code': code }, cache: 'no-store' },
        )
        const lookupData = await responseData(lookup)
        const found = lookupData.docs?.[0] as Room | undefined
        if (!found) {
          throw new Error('We could not find that room. Check the code and try again.')
        }

        const session = readRoomSession()
        const id = existingId || (session?.code === code ? session.playerId : playerId())
        const joinResponse = await fetch(`/api/game-rooms/${found.id}/actions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-room-code': found.code,
          },
          body: JSON.stringify({ type: 'join', playerId: id, name: displayName }),
        })
        const joinData = await responseData(joinResponse)
        const saved = toRoom(joinData.doc || joinData)

        setMe(id)
        meRef.current = id
        commitRoom(saved)
        writeRoomSession({ playerId: id, name: displayName, code: saved.code })
        setShowJoin(false)
        setShowCreate(false)
        window.history.replaceState({}, '', `?room=${saved.code}`)

        if (saved.status === 'lobby') {
          setScreen('lobby')
          screenRef.current = 'lobby'
        } else {
          setEnteringGame(true)
          setScreen('game')
          screenRef.current = 'game'
          window.setTimeout(() => setEnteringGame(false), 1800)
        }
        return true
      } catch (joinError) {
        setError(joinError instanceof Error ? joinError.message : 'Could not join the room.')
        return false
      } finally {
        setBusy(false)
      }
    },
    [commitRoom],
  )

  const joinRoom = async () => {
    if (!joinName.trim() || joinCode.trim().length !== 6) {
      setError('Enter your name and a valid six-character room code.')
      return
    }
    await enterRoom(joinCode, joinName)
  }

  const startGame = async () => {
    if (!room) return
    setError('')
    setEnteringGame(true)
    const saved = await sendAction({ type: 'start', playerId: me })
    if (!saved) {
      setEnteringGame(false)
      return
    }
    setScreen('game')
    screenRef.current = 'game'
    window.setTimeout(() => setEnteringGame(false), 1800)
  }

  const copyInvite = async () => {
    if (!room) return
    await navigator.clipboard.writeText(`${window.location.origin}/?room=${room.code}`)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  const sendMessage = async () => {
    const text = chatMessage.trim().slice(0, 240)
    const currentRoom = latestRoomRef.current
    const currentPlayer = currentRoom?.players.find((player) => player.playerId === meRef.current)
    if (!text || !currentRoom || currentRoom.mode === 'solo' || !currentPlayer) return

    setChatMessage('')
    const saved = await sendAction({ type: 'chat', playerId: currentPlayer.playerId, text })
    if (!saved) setChatMessage((current) => current || text)
  }

  const toggleFullscreen = () => {
    setIsFullscreen((current) => {
      if (current) setShowFullscreenPreview(false)
      return !current
    })
  }

  const pointerPosition = (event: PointerEvent<SVGElement>) => {
    const rect = svgRef.current!.getBoundingClientRect()
    return {
      x: ((event.clientX - rect.left) / rect.width) * BOARD_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * BOARD_HEIGHT,
    }
  }

  const beginDrag = (event: PointerEvent<SVGGElement>, piece: Piece) => {
    const currentRoom = latestRoomRef.current
    if (!currentRoom || currentRoom.status !== 'playing') return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    const point = pointerPosition(event)
    const placedBefore = currentRoom.pieces.filter(isPiecePlaced).map((current) => current.id)
    const pieces = currentRoom.pieces.map((current) =>
      current.group === piece.group ? { ...current, placed: false, locked: false } : current,
    )
    const placedCount = pieces.filter(isPiecePlaced).length
    const dragState = {
      pointerId: event.pointerId,
      group: piece.group,
      anchorId: piece.id,
      lastX: point.x,
      lastY: point.y,
      placedBefore,
    }
    draggingRef.current = dragState
    setDragging(dragState)
    commitRoom({
      ...currentRoom,
      pieces,
      progress: Math.round((placedCount / pieces.length) * 100),
      movingPieceId: String(piece.id),
      movingBy: myPlayer?.name,
      movingAt: new Date().toISOString(),
    })
  }

  const moveDrag = (event: PointerEvent<SVGSVGElement>) => {
    const drag = draggingRef.current
    const currentRoom = latestRoomRef.current
    if (!drag || !currentRoom || event.pointerId !== drag.pointerId) return

    const point = pointerPosition(event)
    const dx = point.x - drag.lastX
    const dy = point.y - drag.lastY
    if (dx === 0 && dy === 0) return

    const nextPieces = currentRoom.pieces.map((piece) =>
      piece.group === drag.group
        ? { ...piece, x: piece.x + dx, y: piece.y + dy, placed: false, locked: false }
        : piece,
    )
    const placedCount = nextPieces.filter(isPiecePlaced).length
    const nextRoomState = {
      ...currentRoom,
      pieces: nextPieces,
      progress: Math.round((placedCount / nextPieces.length) * 100),
      movingBy: myPlayer?.name,
      movingAt: new Date().toISOString(),
    }
    const nextDrag = { ...drag, lastX: point.x, lastY: point.y }
    draggingRef.current = nextDrag
    setDragging(nextDrag)
    commitRoom(nextRoomState)

    if (currentRoom.mode === 'solo') return
    if (Date.now() - lastPushRef.current < 250) return
    lastPushRef.current = Date.now()
    const anchor = nextPieces.find((piece) => piece.id === drag.anchorId)
    if (!anchor) return
    void sendAction(
      {
        type: 'move',
        playerId: meRef.current,
        group: drag.group,
        anchorId: anchor.id,
        x: anchor.x,
        y: anchor.y,
        startedAt: currentRoom.startedAt,
      },
      { apply: false, quiet: true },
    )
  }

  const finishDrag = async (event: PointerEvent<SVGSVGElement>) => {
    const drag = draggingRef.current
    const currentRoom = latestRoomRef.current
    if (!drag || !currentRoom || event.pointerId !== drag.pointerId) return

    draggingRef.current = null
    setDragging(null)

    const { cols, rows } = puzzleConfig(currentRoom)
    const width = BOARD_WIDTH / cols
    const height = BOARD_HEIGHT / rows
    let nextPieces = currentRoom.pieces.map((piece) => ({ ...piece }))
    const originallyPlaced = new Set(drag.placedBefore)
    const originalGroup = drag.group
    let activeGroup = drag.group

    for (const active of nextPieces.filter((piece) => piece.group === activeGroup)) {
      const neighbor = nextPieces.find((candidate) => {
        if (candidate.group === activeGroup) return false
        const adjacent =
          Math.abs(candidate.row - active.row) + Math.abs(candidate.col - active.col) === 1
        if (!adjacent) return false
        const expectedX = candidate.x + (active.col - candidate.col) * width
        const expectedY = candidate.y + (active.row - candidate.row) * height
        return (
          Math.hypot(active.x - expectedX, active.y - expectedY) < Math.min(width, height) * 0.22
        )
      })

      if (neighbor) {
        const dx = neighbor.x + (active.col - neighbor.col) * width - active.x
        const dy = neighbor.y + (active.row - neighbor.row) * height - active.y
        const targetGroup = neighbor.group
        nextPieces = nextPieces.map((piece) =>
          piece.group === activeGroup
            ? { ...piece, x: piece.x + dx, y: piece.y + dy, group: targetGroup }
            : piece,
        )
        activeGroup = targetGroup
        break
      }
    }

    const group = nextPieces.filter((piece) => piece.group === activeGroup)
    const anchor = group[0]
    const shouldPlace =
      group.some(isPiecePlaced) ||
      Math.hypot(anchor.x - anchor.col * width, anchor.y - anchor.row * height) <
        Math.min(width, height) * 0.16

    if (shouldPlace) {
      nextPieces = nextPieces.map((piece) =>
        piece.group === activeGroup
          ? { ...piece, x: piece.col * width, y: piece.row * height, placed: true, locked: false }
          : piece,
      )
    }

    const newlyPlaced = nextPieces.filter(
      (piece) => isPiecePlaced(piece) && !originallyPlaced.has(piece.id),
    ).length
    const placedCount = nextPieces.filter(isPiecePlaced).length
    const progress = Math.round((placedCount / nextPieces.length) * 100)
    const complete = placedCount === nextPieces.length
    const players = currentRoom.players.map((player) =>
      player.playerId === meRef.current
        ? {
            ...player,
            score: player.score + newlyPlaced,
            moves: (player.moves || 0) + 1,
            lastSeen: new Date().toISOString(),
          }
        : player,
    )
    const next: Room = {
      ...currentRoom,
      pieces: nextPieces,
      players,
      progress,
      status: complete ? 'completed' : currentRoom.status,
      completedAt: complete ? new Date().toISOString() : currentRoom.completedAt,
      movingPieceId: undefined,
      movingBy: undefined,
      movingAt: undefined,
    }
    commitRoom(next)

    if (complete && currentRoom.mode === 'solo') {
      const unlocked = Math.min(LEVELS.length, currentRoom.level + 1)
      unlockThrough(unlocked)
    }
    if (currentRoom.mode === 'solo') return

    const before = new Map(currentRoom.pieces.map((piece) => [piece.id, piece]))
    const changed = nextPieces
      .filter((piece) => {
        const previous = before.get(piece.id)
        const different =
          !previous ||
          previous.x !== piece.x ||
          previous.y !== piece.y ||
          previous.group !== piece.group ||
          Boolean(isPiecePlaced(previous)) !== Boolean(isPiecePlaced(piece))
        return different || piece.group === originalGroup || piece.group === activeGroup
      })
      .map((piece) => ({
        id: piece.id,
        x: piece.x,
        y: piece.y,
        group: piece.group,
        placed: isPiecePlaced(piece),
      }))

    settlingRef.current = true
    const saved = await sendAction({
      type: 'settle',
      playerId: meRef.current,
      startedAt: currentRoom.startedAt,
      pieces: changed,
    })
    settlingRef.current = false

    if (!saved) {
      const pending = pendingRoomRef.current
      pendingRoomRef.current = null
      if (pending) commitRoom(pending)
      return
    }

    const pending = pendingRoomRef.current
    if (pending && (saved.revision ?? 0) >= (pending.revision ?? 0)) {
      pendingRoomRef.current = null
    }
  }

  const restart = async () => {
    const currentRoom = latestRoomRef.current
    if (!currentRoom) return

    if (currentRoom.mode === 'solo') {
      commitRoom({
        ...currentRoom,
        status: 'playing',
        pieces: createPieces(puzzleConfig(currentRoom)),
        progress: 0,
        startedAt: new Date().toISOString(),
        completedAt: undefined,
        players: currentRoom.players.map((player) => ({ ...player, score: 0, moves: 0 })),
      })
      return
    }

    await sendAction({ type: 'restart', playerId: meRef.current })
  }

  const keepPlaying = async () => {
    const currentRoom = latestRoomRef.current
    if (!currentRoom) return

    if (currentRoom.mode === 'solo') {
      commitRoom({ ...currentRoom, status: 'playing', completedAt: undefined })
      return
    }

    await sendAction({ type: 'keep-playing', playerId: meRef.current })
  }

  const continueToNextLevel = () => {
    if (!room || room.mode !== 'solo' || room.level >= LEVELS.length) return

    const nextLevel = room.level + 1
    unlockThrough(nextLevel)
    setSelectedLevel(nextLevel)
    commitRoom({
      ...room,
      level: nextLevel,
      imageId: soloArtwork(nextLevel).id,
      status: 'playing',
      pieces: createPieces(levelConfig(nextLevel)),
      progress: 0,
      startedAt: new Date().toISOString(),
      completedAt: undefined,
      players: room.players.map((player) => ({ ...player, score: 0, moves: 0 })),
    })
  }

  const returnHome = () => {
    const currentRoom = latestRoomRef.current
    const player = meRef.current
    if (currentRoom?.mode === 'multi' && player) {
      void fetch(`/api/game-rooms/${currentRoom.id}/actions`, {
        method: 'POST',
        keepalive: true,
        headers: {
          'Content-Type': 'application/json',
          'x-room-code': currentRoom.code,
        },
        body: JSON.stringify({ type: 'leave', playerId: player }),
      }).catch(() => {
        // Leaving is best-effort; the heartbeat window expires on its own.
      })
    }

    pendingRoomRef.current = null
    draggingRef.current = null
    settlingRef.current = false
    latestRoomRef.current = null
    setDragging(null)
    setShowChat(false)
    setRoom(null)
    setScreen('home')
    screenRef.current = 'home'
    setError('')
    setMe('')
    meRef.current = ''
    window.history.replaceState({}, '', '/')
  }

  const myPlayer = room?.players.find((player) => player.playerId === me)
  const onlineCount = (room?.players || []).filter((player) => isPlayerOnline(player)).length
  const sortedPlayers = useMemo(
    () => [...(room?.players || [])].sort((a, b) => b.score - a.score),
    [room?.players],
  )

  if (screen === 'home') {
    return (
      <main className="min-h-screen overflow-hidden bg-[#fffaf2] text-[#27314a]">
        <HomeHeader onJoin={() => setShowJoin(true)} />
        <section className="relative mx-auto grid min-h-[calc(100vh-72px)] max-w-[1500px] items-center gap-10 px-4 py-8 sm:min-h-[calc(100vh-88px)] sm:px-6 sm:py-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14 lg:px-12 xl:px-20">
          <div className="pointer-events-none absolute -left-24 top-20 h-72 w-72 rounded-full bg-[#ffd6ce]/45 blur-3xl" />
          <div className="pointer-events-none absolute bottom-4 right-10 h-80 w-80 rounded-full bg-[#bdeee7]/45 blur-3xl" />

          <div className="relative z-10 max-w-xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#ffd0c6] bg-white px-3 py-2 text-xs font-extrabold text-[#ef6258] shadow-sm sm:mb-6 sm:px-4 sm:text-sm">
              Solo focus or team play
            </div>
            <h1 className="font-display text-[2.75rem] leading-[0.98] font-black tracking-[-0.04em] text-[#25304a] sm:text-6xl xl:text-[5.25rem]">
              Piece together
              <span className="mt-2 block text-[#ff6b61]">happy moments.</span>
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 font-semibold text-[#6d7487] sm:mt-7 sm:text-lg sm:leading-8">
              Relax through 26 progressive solo levels that work offline after your first visit, or
              invite your favorite people and solve one shared picture together.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:mt-9 sm:flex-row">
              <button
                onClick={startSolo}
                className="group inline-flex items-center justify-center gap-3 rounded-2xl bg-[#ff6b61] px-7 py-4 text-base font-black text-white shadow-[0_12px_30px_rgba(255,107,97,.28)] transition hover:-translate-y-1 hover:bg-[#f85c52]"
              >
                Play solo
                <span className="rounded-lg bg-white/20 p-1">
                  <Icon name="arrow" className="h-4 w-4" />
                </span>
              </button>
              <button
                onClick={() => setShowCreate(true)}
                className="inline-flex items-center justify-center gap-3 rounded-2xl border-2 border-[#e5dfd5] bg-white px-7 py-4 text-base font-black text-[#384057] shadow-sm transition hover:-translate-y-1 hover:border-[#ffb5aa]"
              >
                <Icon name="users" />
                Host multiplayer
              </button>
            </div>
            <button
              onClick={() => setShowJoin(true)}
              className="mt-4 text-sm font-black text-[#6f7688] underline decoration-[#ffaaa2] decoration-2 underline-offset-4"
            >
              Already have a room code? Join friends
            </button>
            <div className="mt-7 flex flex-wrap items-center gap-3 text-sm font-bold text-[#747b8c] sm:mt-10 sm:gap-4">
              <div className="flex -space-x-2">
                {COLORS.slice(0, 4).map((color, index) => (
                  <div
                    key={color}
                    className="grid h-9 w-9 place-items-center rounded-full border-2 border-[#fffaf2] text-xs font-black text-white"
                    style={{ backgroundColor: COLOR_HEX[color] }}
                  >
                    {['M', 'L', 'A', 'J'][index]}
                  </div>
                ))}
              </div>
              <span>Up to 8 friends in every room</span>
              <span className="rounded-full bg-[#e8faf7] px-3 py-1.5 text-xs font-black text-[#209e91]">
                Solo works offline
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-3xl">
            <div className="absolute -left-1 top-4 z-20 rotate-[-5deg] rounded-xl bg-white px-3 py-2 shadow-xl sm:-left-8 sm:top-16 sm:rotate-[-7deg] sm:rounded-2xl sm:px-4 sm:py-3">
              <p className="text-xs font-extrabold text-[#8b91a0]">TEAM PROGRESS</p>
              <p className="mt-1 text-2xl font-black text-[#2bb5a8]">68%</p>
            </div>
            <div className="absolute -right-1 bottom-4 z-20 rotate-[4deg] rounded-xl bg-[#fff3bf] px-3 py-2 shadow-xl sm:-right-4 sm:bottom-16 sm:rotate-[6deg] sm:rounded-2xl sm:px-4 sm:py-3">
              <p className="text-sm font-black text-[#866b16]">12 pieces left</p>
            </div>
            <div className="relative overflow-hidden rounded-[1.75rem] border-[6px] border-white bg-white shadow-[0_25px_60px_rgba(55,66,92,.18)] sm:rounded-[2.5rem] sm:border-[10px] sm:shadow-[0_35px_80px_rgba(55,66,92,.2)]">
              <div className="absolute inset-0 z-10 bg-gradient-to-t from-[#18243a]/10 to-transparent" />
              <Image
                src="/images/coastal-puzzle.jpg"
                alt="Colorful coastal village puzzle"
                width={1536}
                height={1024}
                className="aspect-[3/2] h-full w-full object-cover"
              />
              <div className="absolute bottom-3 left-3 z-20 flex items-center gap-2 rounded-xl bg-white/90 px-3 py-2 shadow-lg backdrop-blur sm:bottom-5 sm:left-5 sm:gap-3 sm:rounded-2xl sm:px-4 sm:py-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#e8faf7] text-[#19a99d]">
                  <PuzzleMark className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-extrabold text-[#9499a6]">TODAY&apos;S PUZZLE</p>
                  <p className="font-black text-[#30384e]">Mediterranean Dream</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="levels"
          className="border-y border-[#eee7dd] bg-white/70 px-4 py-5 sm:px-6 sm:py-7"
        >
          <div className="mx-auto flex max-w-6xl items-center gap-4 overflow-x-auto pb-1">
            <p className="mr-2 shrink-0 text-xs font-black tracking-[0.16em] text-[#969baa]">
              SOLO LEVELS
            </p>
            {LEVELS.map((level) => {
              const locked = level.level > unlockedLevel
              const artwork = soloArtwork(level.level)
              return (
                <button
                  key={level.level}
                  disabled={locked}
                  onClick={() => setSelectedLevel(level.level)}
                  className={`flex min-w-48 items-center gap-3 rounded-2xl border p-2.5 text-left transition ${
                    selectedLevel === level.level
                      ? 'border-[#ff8b81] bg-[#fff0ed] shadow-sm'
                      : 'border-[#ece6dd] bg-white hover:border-[#ffc0b8]'
                  } disabled:cursor-not-allowed disabled:opacity-45`}
                >
                  <span className="relative h-12 w-16 shrink-0 overflow-hidden rounded-xl">
                    <Image
                      src={artwork.src}
                      alt=""
                      width={160}
                      height={100}
                      className={`h-full w-full object-cover ${locked ? 'opacity-35 grayscale' : ''}`}
                    />
                    {locked && (
                      <span className="absolute inset-0 grid place-items-center text-[#5b6273]">
                        <Icon name="lock" className="h-4 w-4" />
                      </span>
                    )}
                  </span>
                  <span>
                    <span className="block text-xs font-black text-[#3c445a]">
                      LEVEL {level.level}
                    </span>
                    <span className="block max-w-24 truncate text-[11px] font-bold text-[#ff746b]">
                      Anime · {artwork.category}
                    </span>
                    <span className="text-[10px] font-bold text-[#9a9eaa]">
                      {level.cols * level.rows} pieces
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        <section
          id="how-it-works"
          className="scroll-mt-20 bg-[#fffaf2] px-4 py-16 sm:px-6 sm:py-24"
        >
          <div className="mx-auto max-w-6xl">
            <div className="max-w-2xl">
              <p className="text-xs font-black tracking-[0.16em] text-[#ff6b61]">HOW IT WORKS</p>
              <h2 className="font-display mt-3 text-3xl font-black sm:text-5xl">
                From picture to finished puzzle.
              </h2>
              <p className="mt-4 text-base leading-7 font-semibold text-[#747b8c] sm:text-lg">
                Start alone or bring friends. Every puzzle keeps the controls simple so the picture
                stays at the center.
              </p>
            </div>
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {[
                {
                  step: '01',
                  title: 'Choose a picture',
                  copy: 'Pick a solo level or let the multiplayer host choose an artwork and puzzle size.',
                },
                {
                  step: '02',
                  title: 'Move and connect',
                  copy: 'Drag pieces around the board. Nearby matching edges snap into groups automatically.',
                },
                {
                  step: '03',
                  title: 'Finish together',
                  copy: 'Track progress, compare moves, chat with the team, and complete the full picture.',
                },
              ].map((item) => (
                <article
                  key={item.step}
                  className="rounded-[1.75rem] border border-[#ebe4da] bg-white p-6 shadow-[0_16px_45px_rgba(67,57,45,.07)]"
                >
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#fff0ed] text-sm font-black text-[#ff6b61]">
                    {item.step}
                  </span>
                  <h3 className="font-display mt-6 text-2xl font-black">{item.title}</h3>
                  <p className="mt-3 leading-7 font-semibold text-[#7f8493]">{item.copy}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          id="friends"
          className="scroll-mt-20 bg-[#293249] px-4 py-16 text-white sm:px-6 sm:py-24"
        >
          <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <p className="text-xs font-black tracking-[0.16em] text-[#69d9cc]">FOR FRIENDS</p>
              <h2 className="font-display mt-3 text-3xl font-black sm:text-5xl">
                One board. Everyone moving.
              </h2>
              <p className="mt-5 max-w-xl text-base leading-7 font-semibold text-white/70 sm:text-lg">
                Create a private room, share its six-character code, and solve in real time with up
                to eight people. Team chat, move counts, and progress stay in one place.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <button
                  onClick={() => setShowCreate(true)}
                  className="rounded-2xl bg-[#ff6b61] px-6 py-3.5 font-black text-white shadow-[0_12px_28px_rgba(255,107,97,.3)]"
                >
                  Host a room
                </button>
                <button
                  onClick={() => setShowJoin(true)}
                  className="rounded-2xl border border-white/20 bg-white/10 px-6 py-3.5 font-black text-white"
                >
                  Join with a code
                </button>
              </div>
            </div>
            <div className="overflow-hidden rounded-[2rem] border border-white/10 bg-white/5 p-3 shadow-2xl">
              <Image
                src="/images/puzzles/art-24.jpg"
                alt="Friends exploring a colorful coral research bay"
                width={1536}
                height={1024}
                className="aspect-[3/2] w-full rounded-[1.4rem] object-cover"
              />
            </div>
          </div>
        </section>

        {(showCreate || showJoin) && (
          <div className="fixed inset-0 z-50 grid place-items-center bg-[#1f2940]/45 p-0 backdrop-blur-sm sm:p-5">
            <div
              className={`h-full max-h-none w-full overflow-y-auto rounded-none bg-white p-4 shadow-2xl sm:h-auto sm:max-h-[92vh] sm:rounded-[2rem] sm:p-7 ${
                showCreate ? 'max-w-4xl' : 'max-w-md'
              }`}
            >
              <div className="mb-6 flex items-start justify-between">
                <div>
                  <p className="text-xs font-black tracking-[0.14em] text-[#ff6b61]">
                    {showCreate ? 'NEW ADVENTURE' : 'PLAY TOGETHER'}
                  </p>
                  <h2 className="font-display mt-2 text-2xl font-black text-[#293249] sm:text-3xl">
                    {showCreate ? 'Create your room' : 'Join a room'}
                  </h2>
                </div>
                <button
                  aria-label="Close dialog"
                  onClick={() => {
                    setShowCreate(false)
                    setShowJoin(false)
                    setError('')
                  }}
                  className="grid h-10 w-10 place-items-center rounded-full bg-[#f4f1ec] text-xl font-bold text-[#6e7483]"
                >
                  ×
                </button>
              </div>

              <label className="mb-2 block text-sm font-black text-[#454d62]" htmlFor="player-name">
                Your name
              </label>
              <input
                id="player-name"
                value={showCreate ? name : joinName}
                onChange={(event) =>
                  showCreate ? setName(event.target.value) : setJoinName(event.target.value)
                }
                placeholder="What should friends call you?"
                maxLength={24}
                className="w-full rounded-2xl border-2 border-[#ebe6df] bg-[#fcfbf8] px-4 py-3.5 font-bold outline-none transition focus:border-[#ff9c92]"
              />

              {showJoin ? (
                <>
                  <label
                    className="mt-5 mb-2 block text-sm font-black text-[#454d62]"
                    htmlFor="room-code"
                  >
                    Room code
                  </label>
                  <input
                    id="room-code"
                    value={joinCode}
                    onChange={(event) =>
                      setJoinCode(
                        event.target.value
                          .toUpperCase()
                          .replace(/[^A-Z0-9]/g, '')
                          .slice(0, 6),
                      )
                    }
                    placeholder="ABC123"
                    className="w-full rounded-2xl border-2 border-[#ebe6df] bg-[#fcfbf8] px-4 py-3.5 text-center text-2xl font-black tracking-[0.3em] uppercase outline-none transition focus:border-[#ff9c92]"
                  />
                </>
              ) : (
                <div className="mt-5">
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <p className="font-black text-[#30384e]">Choose one picture</p>
                      <p className="text-xs font-bold text-[#8d929f]">
                        Everyone in the room will solve this image.
                      </p>
                    </div>
                    <span className="rounded-full bg-[#ecfaf7] px-3 py-1 text-xs font-black text-[#229c8f]">
                      {selectedPieceCount} pieces
                    </span>
                  </div>
                  <div className="mb-4 rounded-2xl bg-[#f6f3ee] p-2">
                    <p className="px-2 pt-1 pb-2 text-xs font-black text-[#6d7487]">
                      Choose puzzle size
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {([24, 50, 80] as const).map((pieceCount) => (
                        <button
                          key={pieceCount}
                          onClick={() => setSelectedPieceCount(pieceCount)}
                          className={`rounded-xl px-3 py-2.5 text-sm font-black transition ${
                            selectedPieceCount === pieceCount
                              ? 'bg-[#ff6b61] text-white shadow-sm'
                              : 'bg-white text-[#61687a] hover:bg-[#fff0ed]'
                          }`}
                        >
                          {pieceCount} pieces
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
                    {CATEGORIES.map((category) => (
                      <button
                        key={category}
                        onClick={() => setSelectedCategory(category)}
                        className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-black transition ${
                          selectedCategory === category
                            ? 'bg-[#293249] text-white'
                            : 'bg-[#f3f0eb] text-[#747b8c] hover:bg-[#ebe6df]'
                        }`}
                      >
                        {category}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-5">
                    {ARTWORKS.filter(
                      (artwork) =>
                        selectedCategory === 'All' ||
                        (selectedCategory === 'Anime scenarios' && artwork.id !== 'coast') ||
                        artwork.category === selectedCategory,
                    ).map((artwork) => (
                      <button
                        key={artwork.id}
                        onClick={() => setSelectedImageId(artwork.id)}
                        className={`group overflow-hidden rounded-xl border-3 text-left transition ${
                          selectedImageId === artwork.id
                            ? 'border-[#ff6b61] shadow-md'
                            : 'border-transparent hover:border-[#ffd0ca]'
                        }`}
                      >
                        <Image
                          src={artwork.src}
                          alt={artwork.title}
                          width={240}
                          height={160}
                          className="aspect-[3/2] w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                        <span className="block bg-[#f8f6f2] px-2 py-1.5">
                          <span className="block truncate text-[10px] font-black text-[#555d71]">
                            {artwork.title}
                          </span>
                          <span className="block truncate text-[9px] font-bold text-[#a26b65]">
                            {artwork.id === 'coast'
                              ? artwork.category
                              : `Anime · ${artwork.category}`}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {error && (
                <p className="mt-4 rounded-xl bg-[#fff0ed] px-4 py-3 text-sm font-bold text-[#d44d43]">
                  {error}
                </p>
              )}
              <button
                disabled={busy}
                onClick={showCreate ? createRoom : joinRoom}
                className="mt-6 w-full rounded-2xl bg-[#ff6b61] px-6 py-4 font-black text-white shadow-[0_10px_24px_rgba(255,107,97,.24)] transition hover:bg-[#f55c52] disabled:opacity-60"
              >
                {busy ? 'Connecting…' : showCreate ? 'Create room' : 'Join the puzzle'}
              </button>
            </div>
          </div>
        )}
        {enteringGame && <GameLoadingOverlay />}
      </main>
    )
  }

  if (!room) return null

  if (screen === 'lobby') {
    const isHost = room.hostId === me
    const artwork = artworkFor(room.imageId)
    return (
      <main className="min-h-screen bg-[#fffaf2] text-[#293249]">
        <HomeHeader onJoin={returnHome} compact />
        <section className="mx-auto grid max-w-6xl gap-5 px-4 py-6 sm:gap-8 sm:px-6 sm:py-10 lg:grid-cols-[1fr_0.72fr] lg:py-12">
          <div className="overflow-hidden rounded-[1.75rem] bg-white p-3 shadow-[0_24px_70px_rgba(52,61,86,.12)] sm:rounded-[2.5rem] sm:p-5">
            <div className="relative overflow-hidden rounded-[1.25rem] sm:rounded-[1.8rem]">
              <Image
                src={artwork.src}
                alt={`${artwork.title} puzzle preview`}
                width={1536}
                height={1024}
                className="aspect-[3/2] w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#202a41]/65 via-transparent to-transparent" />
              <div className="absolute right-3 bottom-3 left-3 flex items-end justify-between gap-3 text-white sm:right-5 sm:bottom-5 sm:left-5">
                <div>
                  <p className="text-xs font-black tracking-[0.14em] text-white/70">
                    MULTIPLAYER PUZZLE
                  </p>
                  <h1 className="font-display mt-1 text-xl font-black sm:text-3xl">
                    {artwork.title}
                  </h1>
                </div>
                <p className="rounded-xl bg-white/20 px-3 py-2 text-sm font-black backdrop-blur">
                  {room.pieceCount || room.pieces.length || 24} pieces
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-[1.75rem] bg-white p-5 shadow-[0_24px_70px_rgba(52,61,86,.12)] sm:rounded-[2.5rem] sm:p-7">
            <p className="text-xs font-black tracking-[0.14em] text-[#ff6b61]">YOUR PRIVATE ROOM</p>
            <h2 className="font-display mt-2 text-3xl font-black">Gather your crew</h2>
            <p className="mt-2 text-sm leading-6 font-semibold text-[#858a98]">
              Share this code or copy the invite link. The puzzle starts when your friends arrive.
            </p>
            <button
              onClick={copyInvite}
              className="mt-6 flex w-full items-center justify-between rounded-2xl border-2 border-dashed border-[#ffb7ae] bg-[#fff4f1] px-5 py-4"
            >
              <span className="text-2xl font-black tracking-[0.24em] text-[#e95d54]">
                {room.code}
              </span>
              <span className="flex items-center gap-2 text-sm font-black text-[#d9554d]">
                <Icon name="copy" className="h-4 w-4" />
                {copied ? 'Copied!' : 'Copy link'}
              </span>
            </button>
            <div className="mt-7 flex items-center justify-between">
              <p className="font-black">Players ({room.players.length}/8)</p>
              <span className="flex items-center gap-2 text-xs font-bold text-[#24a896]">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#2bc1ad]" />
                Room is live
              </span>
            </div>
            <div className="mt-3 space-y-2">
              {room.players.map((player) => (
                <div
                  key={player.playerId}
                  className="flex items-center gap-3 rounded-2xl bg-[#f8f6f2] p-3"
                >
                  <div
                    className="grid h-10 w-10 place-items-center rounded-xl font-black text-white"
                    style={{ backgroundColor: COLOR_HEX[player.color] }}
                  >
                    {player.name.slice(0, 1).toUpperCase()}
                  </div>
                  <p className="flex-1 font-black">{player.name}</p>
                  {player.playerId === room.hostId && (
                    <span className="rounded-full bg-[#fff1bd] px-2.5 py-1 text-[10px] font-black text-[#8b711d]">
                      HOST
                    </span>
                  )}
                </div>
              ))}
            </div>
            {error && <p className="mt-4 text-sm font-bold text-[#d44d43]">{error}</p>}
            {isHost ? (
              <button
                onClick={startGame}
                className="mt-7 w-full rounded-2xl bg-[#ff6b61] px-6 py-4 font-black text-white shadow-[0_12px_26px_rgba(255,107,97,.24)]"
              >
                Start puzzle together
              </button>
            ) : (
              <div className="mt-7 rounded-2xl bg-[#ecfaf7] px-5 py-4 text-center font-black text-[#229c8f]">
                Waiting for the host to begin…
              </div>
            )}
          </div>
        </section>
        {enteringGame && <GameLoadingOverlay />}
      </main>
    )
  }

  const { cols, rows } = puzzleConfig(room)
  const activeArtwork = artworkFor(room.imageId)
  const pieceWidth = BOARD_WIDTH / cols
  const pieceHeight = BOARD_HEIGHT / rows
  const orderedPieces = [...room.pieces].sort((a, b) => {
    if (a.group === dragging?.group) return 1
    if (b.group === dragging?.group) return -1
    return Number(isPiecePlaced(a)) - Number(isPiecePlaced(b))
  })

  return (
    <main className="min-h-screen bg-[#f5f2ec] text-[#293249]">
      <header className="flex min-h-16 flex-wrap items-center justify-between gap-2 border-b border-[#e7e1d7] bg-white px-3 py-2.5 sm:min-h-20 sm:gap-4 sm:px-5 sm:py-3 lg:px-8">
        <button
          onClick={returnHome}
          className="flex items-center gap-3 text-left [&>span:last-child]:hidden sm:[&>span:last-child]:block"
        >
          <Logo />
        </button>
        <div className="flex items-center gap-2 sm:gap-5">
          <div className="hidden text-right sm:block">
            <p className="text-[10px] font-black tracking-[0.12em] text-[#a1a5af]">
              {room.mode === 'solo' ? 'MODE' : 'ROOM'}
            </p>
            <p className="font-black tracking-[0.15em]">
              {room.mode === 'solo' ? 'SOLO' : room.code}
            </p>
          </div>
          <div className="hidden h-9 w-px bg-[#ebe6de] sm:block" />
          <div className="flex items-center gap-1.5 rounded-xl bg-[#f5f3ef] px-2.5 py-2 text-sm font-black sm:gap-2 sm:px-3 sm:text-base">
            <Icon name="clock" className="h-4 w-4 text-[#ff6b61]" />
            {formatTime(seconds)}
          </div>
          {room.mode !== 'solo' && (
            <>
              <button
                onClick={() => setShowChat(true)}
                className="grid h-10 w-10 place-items-center rounded-xl bg-[#ecfaf7] text-[#209e91]"
                aria-label="Open team chat"
                title="Team chat"
              >
                <Icon name="chat" className="h-5 w-5" />
              </button>
              <button
                onClick={copyInvite}
                className="hidden items-center gap-2 rounded-xl bg-[#293249] px-4 py-2.5 text-sm font-black text-white md:flex"
              >
                <Icon name="users" className="h-4 w-4" />
                Invite
              </button>
            </>
          )}
        </div>
      </header>

      {error && (
        <div className="mx-3 mt-3 rounded-xl bg-[#fff0ed] px-4 py-3 text-sm font-bold text-[#d44d43] sm:mx-4 lg:mx-6">
          {error}
        </div>
      )}

      <div className="grid min-h-[calc(100vh-64px)] lg:min-h-[calc(100vh-80px)] lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="flex min-w-0 flex-col p-3 sm:p-4 lg:p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 sm:mb-4">
            <div>
              <p className="text-xs font-black tracking-[0.14em] text-[#ff6b61]">
                {room.mode === 'solo'
                  ? `SOLO LEVEL ${room.level} · ANIME ${activeArtwork.category}`
                  : `MULTIPLAYER · ${
                      activeArtwork.id === 'coast'
                        ? activeArtwork.category
                        : `ANIME ${activeArtwork.category}`
                    }`}{' '}
                · {cols * rows} PIECES
              </p>
              <h1 className="font-display mt-1 text-xl font-black sm:text-2xl">
                {activeArtwork.title}
              </h1>
            </div>
            <div className="flex w-full items-center gap-2 overflow-x-auto pb-1 sm:w-auto sm:pb-0">
              <button
                onMouseDown={() => setHint(true)}
                onMouseUp={() => setHint(false)}
                onMouseLeave={() => setHint(false)}
                className="flex min-w-0 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#ded8ce] bg-white px-3 py-2.5 text-sm font-black shadow-sm sm:flex-none sm:px-4"
              >
                <Icon name="hint" className="h-4 w-4 text-[#f3a918]" />
                Hold for hint
              </button>
              <button
                onClick={toggleFullscreen}
                className="flex items-center gap-2 rounded-xl border border-[#ded8ce] bg-white px-3 py-2.5 text-sm font-black shadow-sm"
                aria-label={isFullscreen ? 'Exit board fullscreen' : 'Open board fullscreen'}
                title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen board'}
              >
                <Icon name="expand" className="h-4 w-4 text-[#596176]" />
                <span className="hidden xl:inline">
                  {isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                </span>
              </button>
              <button
                onClick={restart}
                className="grid h-10 w-10 place-items-center rounded-xl border border-[#ded8ce] bg-white text-[#73798a] shadow-sm"
                aria-label="Restart puzzle"
              >
                <Icon name="restart" className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            ref={boardShellRef}
            className={`board-shell relative mx-auto w-full max-w-[1100px] flex-1 ${
              isFullscreen ? 'board-fullscreen' : ''
            }`}
          >
            <button
              onClick={() => setShowFullscreenPreview(true)}
              className="fullscreen-info absolute top-4 left-4 z-30 h-11 w-11 items-center justify-center rounded-full bg-white font-display text-xl font-black text-[#384057] shadow-xl"
              aria-label="Show complete picture"
              title="Show complete picture"
            >
              i
            </button>
            {room.mode !== 'solo' && (
              <button
                onClick={() => setShowChat(true)}
                className="fullscreen-chat absolute top-4 left-18 z-30 h-11 w-11 items-center justify-center rounded-full bg-[#209e91] text-white shadow-xl"
                aria-label="Open team chat"
                title="Team chat"
              >
                <Icon name="chat" className="h-5 w-5" />
              </button>
            )}
            <button
              onClick={toggleFullscreen}
              className="fullscreen-exit absolute top-4 right-4 z-30 items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-black text-[#384057] shadow-xl"
              aria-label="Exit board fullscreen"
            >
              <Icon name="expand" className="h-4 w-4" />
              Exit fullscreen
            </button>
            <div className="absolute inset-x-8 top-5 bottom-[-14px] rounded-[2rem] bg-[#c8a66d]" />
            <div className="absolute inset-x-4 top-2 bottom-[-7px] rounded-[2rem] bg-[#e1c590]" />
            <div className="board-frame relative overflow-hidden rounded-[1rem] border-[5px] border-[#f0d8ab] bg-[#eadfcf] shadow-[0_16px_40px_rgba(69,59,46,.2)] sm:rounded-[1.65rem] sm:border-[9px] sm:shadow-[0_24px_60px_rgba(69,59,46,.22)]">
              <svg
                ref={svgRef}
                viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`}
                className="block aspect-[3/2] w-full touch-none select-none bg-[#d9d0c3]"
                onPointerMove={moveDrag}
                onPointerUp={finishDrag}
                onPointerCancel={finishDrag}
                aria-label="Collaborative jigsaw puzzle board"
              >
                <defs>
                  <filter id="pieceShadow" x="-30%" y="-30%" width="160%" height="160%">
                    <feDropShadow
                      dx="0"
                      dy="5"
                      stdDeviation="5"
                      floodColor="#27314a"
                      floodOpacity=".28"
                    />
                  </filter>
                  <pattern id="boardDots" width="26" height="26" patternUnits="userSpaceOnUse">
                    <circle cx="2" cy="2" r="1.5" fill="#bdb4a7" opacity=".45" />
                  </pattern>
                  {orderedPieces.map((piece) => (
                    <clipPath
                      id={`clip-${piece.id}`}
                      key={`clip-${piece.id}`}
                      clipPathUnits="userSpaceOnUse"
                    >
                      <path
                        d={piecePath(
                          pieceWidth,
                          pieceHeight,
                          pieceEdges(piece.row, piece.col, rows, cols),
                        )}
                      />
                    </clipPath>
                  ))}
                </defs>
                <rect width={BOARD_WIDTH} height={BOARD_HEIGHT} fill="url(#boardDots)" />
                {hint && (
                  <image
                    href={activeArtwork.src}
                    width={BOARD_WIDTH}
                    height={BOARD_HEIGHT}
                    preserveAspectRatio="xMidYMid slice"
                    opacity=".35"
                  />
                )}
                {orderedPieces.map((piece) => {
                  const edges = pieceEdges(piece.row, piece.col, rows, cols)
                  const path = piecePath(pieceWidth, pieceHeight, edges)
                  const active = piece.group === dragging?.group
                  return (
                    <g
                      key={piece.id}
                      style={{ transform: `translate(${piece.x}px, ${piece.y}px)` }}
                      onPointerDown={(event) => beginDrag(event, piece)}
                      className={`${active ? 'duration-0' : 'transition-transform duration-150 ease-linear'} cursor-grab active:cursor-grabbing`}
                      filter={active ? 'url(#pieceShadow)' : undefined}
                    >
                      <g clipPath={`url(#clip-${piece.id})`}>
                        <image
                          href={activeArtwork.src}
                          x={-piece.col * pieceWidth}
                          y={-piece.row * pieceHeight}
                          width={BOARD_WIDTH}
                          height={BOARD_HEIGHT}
                          preserveAspectRatio="xMidYMid slice"
                        />
                        {active && (
                          <rect
                            x="-40"
                            y="-40"
                            width={pieceWidth + 80}
                            height={pieceHeight + 80}
                            fill="#fff"
                            opacity=".08"
                          />
                        )}
                      </g>
                      <path
                        d={path}
                        fill="none"
                        stroke={
                          isPiecePlaced(piece)
                            ? 'rgba(255,255,255,.5)'
                            : 'rgba(255,255,255,.72)'
                        }
                        strokeWidth={active ? 4 : 2}
                        vectorEffect="non-scaling-stroke"
                      />
                    </g>
                  )
                })}
              </svg>
              {room.movingBy &&
                room.movingAt &&
                Date.now() - new Date(room.movingAt).getTime() < 6000 && (
                <div className="absolute top-4 left-4 rounded-xl bg-[#293249]/90 px-3 py-2 text-xs font-black text-white shadow-lg backdrop-blur">
                  {room.movingBy} is moving a piece
                </div>
              )}
            </div>
            {isFullscreen && showFullscreenPreview && (
              <div
                className="absolute inset-0 z-40 flex items-center justify-center bg-[#131a2b]/90 p-5 backdrop-blur-md sm:p-10"
                role="dialog"
                aria-modal="true"
                aria-label={`Complete picture: ${activeArtwork.title}`}
                onClick={() => setShowFullscreenPreview(false)}
              >
                <div
                  className="flex max-h-full w-full max-w-6xl flex-col"
                  onClick={(event) => event.stopPropagation()}
                >
                  <div className="mb-3 flex items-center justify-between gap-4 text-white">
                    <div>
                      <p className="text-xs font-black tracking-[0.14em] text-white/65">
                        COMPLETE PICTURE
                      </p>
                      <h2 className="font-display text-xl font-black sm:text-2xl">
                        {activeArtwork.title}
                      </h2>
                    </div>
                    <button
                      onClick={() => setShowFullscreenPreview(false)}
                      className="rounded-xl bg-white px-4 py-2.5 text-sm font-black text-[#384057] shadow-xl"
                    >
                      Close
                    </button>
                  </div>
                  <Image
                    src={activeArtwork.src}
                    alt={`${activeArtwork.title} complete picture`}
                    width={1536}
                    height={1024}
                    className="min-h-0 w-full flex-1 rounded-2xl object-contain shadow-2xl"
                    priority
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        <aside className="border-t border-[#e3ddd3] bg-white p-4 sm:p-5 lg:border-t-0 lg:border-l lg:p-6">
          <div className="rounded-2xl bg-[#fff4f1] p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-black">Puzzle progress</p>
              <p className="text-xl font-black text-[#ff6b61]">{room.progress}%</p>
            </div>
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#f2dcd7]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#ff7a6f] to-[#ffad73] transition-all duration-500"
                style={{ width: `${room.progress}%` }}
              />
            </div>
            <p className="mt-2 text-xs font-bold text-[#8d929e]">
              {room.pieces.filter(isPiecePlaced).length} of {room.pieces.length} pieces
              placed
            </p>
          </div>

          <div className="mt-7 flex items-center justify-between">
            <h2 className="font-display text-xl font-black">
              {room.mode === 'solo' ? 'Your score' : 'Your team'}
            </h2>
            <span className="rounded-full bg-[#ecfaf7] px-2.5 py-1 text-xs font-black text-[#21a294]">
              {room.mode === 'solo' ? `${room.progress}% done` : `${onlineCount} online`}
            </span>
          </div>
          <div className="mt-4 space-y-3">
            {sortedPlayers.map((player, index) => (
              <div key={player.playerId} className="flex items-center gap-3">
                <div className="relative">
                  <div
                    className="grid h-11 w-11 place-items-center rounded-2xl font-black text-white"
                    style={{ backgroundColor: COLOR_HEX[player.color] }}
                  >
                    {player.name.slice(0, 1).toUpperCase()}
                  </div>
                  <span
                    className={`absolute -right-0.5 -bottom-0.5 h-3.5 w-3.5 rounded-full border-2 border-white ${
                      isPlayerOnline(player) ? 'bg-[#35c59e]' : 'bg-[#c9c5bd]'
                    }`}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-black">
                    {player.name}{' '}
                    {player.playerId === me && (
                      <span className="text-xs text-[#a0a4ad]">(you)</span>
                    )}
                  </p>
                  <p className="text-xs font-bold text-[#969aa5]">Contributor #{index + 1}</p>
                </div>
                <div className="text-right">
                  <p className="font-black text-[#40475b]">{player.score}</p>
                  <p className="text-[10px] font-bold text-[#a1a5ae]">PIECES</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 overflow-hidden rounded-2xl">
            <div className="relative">
              <Image
                src={activeArtwork.src}
                alt={`${activeArtwork.title} completed puzzle preview`}
                width={1536}
                height={1024}
                className="aspect-[3/2] w-full object-cover"
              />
              <div className="absolute inset-0 grid place-items-center bg-[#26314a]/10">
                <span className="rounded-lg bg-white/90 px-3 py-1.5 text-xs font-black shadow-sm">
                  ORIGINAL
                </span>
              </div>
            </div>
          </div>
          <p className="mt-3 text-center text-xs font-bold text-[#9a9ea8]">
            Drag pieces close to connect them
          </p>
        </aside>
      </div>

      {room.mode !== 'solo' && showChat && (
        <aside
          className="fixed top-0 right-0 z-[140] flex h-dvh w-full max-w-[390px] flex-col border-l border-[#e3ddd3] bg-white shadow-[-24px_0_70px_rgba(31,41,64,.22)]"
          aria-label="Team chat and activity"
        >
          <div className="flex items-center justify-between border-b border-[#ece7df] px-5 py-4">
            <div>
              <p className="text-xs font-black tracking-[0.14em] text-[#209e91]">TEAM ROOM</p>
              <h2 className="font-display mt-1 text-2xl font-black">Chat & activity</h2>
            </div>
            <button
              onClick={() => setShowChat(false)}
              className="grid h-10 w-10 place-items-center rounded-full bg-[#f3f0eb] text-xl font-bold text-[#697083]"
              aria-label="Close team chat"
            >
              ×
            </button>
          </div>

          <div className="border-b border-[#ece7df] p-5">
            <div className="flex items-center justify-between rounded-2xl bg-[#fff4f1] p-4">
              <div>
                <p className="text-xs font-black text-[#9b7a74]">PUZZLE PROGRESS</p>
                <p className="mt-1 text-sm font-bold text-[#7a7f8d]">
                  {room.pieces.filter(isPiecePlaced).length} of {room.pieces.length}{' '}
                  placed
                </p>
              </div>
              <p className="text-3xl font-black text-[#ff6b61]">{room.progress}%</p>
            </div>
            <div className="mt-4">
              <div className="mb-3 flex items-center justify-between">
                <p className="font-black">All players</p>
                <span className="text-xs font-black text-[#209e91]">
                  {onlineCount} online
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {sortedPlayers.map((player) => (
                  <div
                    key={player.playerId}
                    className="flex min-w-0 items-center gap-2 rounded-xl bg-[#f7f5f1] p-2.5"
                  >
                    <span
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-xs font-black text-white"
                      style={{ backgroundColor: COLOR_HEX[player.color] }}
                    >
                      {player.name.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-black">{player.name}</span>
                      <span className="block text-[10px] font-bold text-[#969aa5]">
                        {player.moves || 0} moves · {player.score} placed
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
            {(room.messages || []).length === 0 ? (
              <div className="grid h-full place-items-center text-center">
                <div>
                  <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#ecfaf7] text-[#209e91]">
                    <Icon name="chat" />
                  </span>
                  <p className="mt-3 font-black">Start the conversation</p>
                  <p className="mt-1 text-sm font-semibold text-[#9297a5]">
                    Cheer your team on while you solve.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {(room.messages || []).map((message) => {
                  const mine = message.playerId === me
                  return (
                    <div
                      key={message.id || `${message.playerId}-${message.createdAt}`}
                      className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                          mine
                            ? 'rounded-br-md bg-[#293249] text-white'
                            : 'rounded-bl-md bg-[#f2f0ec] text-[#384057]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4">
                          <p
                            className={`text-[10px] font-black ${
                              mine ? 'text-white/65' : 'text-[#209e91]'
                            }`}
                          >
                            {mine ? 'YOU' : message.name.toUpperCase()}
                          </p>
                          <p
                            className={`text-[9px] font-bold ${
                              mine ? 'text-white/50' : 'text-[#a2a6b0]'
                            }`}
                          >
                            {new Date(message.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                        <p className="mt-1.5 text-sm leading-5 font-semibold break-words">
                          {message.text}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <form
            className="border-t border-[#ece7df] p-4"
            onSubmit={(event) => {
              event.preventDefault()
              void sendMessage()
            }}
          >
            <label className="sr-only" htmlFor="team-chat-message">
              Message your team
            </label>
            <div className="flex items-center gap-2 rounded-2xl bg-[#f4f2ee] p-2">
              <input
                id="team-chat-message"
                value={chatMessage}
                onChange={(event) => setChatMessage(event.target.value)}
                maxLength={240}
                placeholder="Message your team…"
                className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm font-bold outline-none placeholder:text-[#a1a5ae]"
              />
              <button
                type="submit"
                disabled={!chatMessage.trim()}
                className="grid h-10 w-10 place-items-center rounded-xl bg-[#ff6b61] text-white transition disabled:opacity-40"
                aria-label="Send message"
              >
                <Icon name="arrow" className="h-5 w-5" />
              </button>
            </div>
          </form>
        </aside>
      )}

      {room.status === 'completed' && (
        <div className="fixed inset-0 z-[160] grid place-items-center overflow-y-auto bg-[#202a41]/55 p-3 backdrop-blur-md sm:p-5">
          <div className="win-pop relative my-auto w-full max-w-lg rounded-[1.75rem] bg-white p-5 text-center shadow-2xl sm:rounded-[2.5rem] sm:p-8">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-[1.4rem] bg-[#fff1bd] text-[#f0a91d] shadow-lg sm:h-20 sm:w-20 sm:rounded-[1.7rem]">
              <PuzzleMark className="h-9 w-9" />
            </div>
            <p className="mt-6 text-xs font-black tracking-[0.16em] text-[#ff6b61]">
              PUZZLE COMPLETE
            </p>
            <h2 className="font-display mt-2 text-3xl font-black text-[#293249] sm:text-4xl">
              {room.mode === 'solo' ? 'Level complete!' : 'Beautiful teamwork!'}
            </h2>
            <p className="mt-3 font-semibold text-[#7f8493]">
              {room.mode === 'solo'
                ? 'You placed every piece and unlocked the next challenge.'
                : 'Your crew completed the picture together.'}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:mt-7">
              <div className="rounded-2xl bg-[#f7f4ef] p-4">
                <p className="text-xs font-black text-[#9a9ea8]">TOTAL TIME</p>
                <p className="mt-1 text-2xl font-black">{formatTime(seconds)}</p>
              </div>
              <div className="rounded-2xl bg-[#ecfaf7] p-4">
                <p className="text-xs font-black text-[#66a9a1]">
                  {room.mode === 'solo' ? 'NEXT UNLOCK' : 'TEAM SCORE'}
                </p>
                <p className="mt-1 text-2xl font-black text-[#209e91]">
                  {room.mode === 'solo'
                    ? room.level === LEVELS.length
                      ? 'Master!'
                      : `Level ${room.level + 1}`
                    : `${room.players.reduce((total, player) => total + player.score, 0)} pieces`}
                </p>
              </div>
            </div>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button
                onClick={returnHome}
                className="flex-1 rounded-2xl border-2 border-[#e8e3db] px-5 py-3.5 font-black"
              >
                Back home
              </button>
              <button
                onClick={
                  room.mode === 'solo' && room.level < LEVELS.length ? continueToNextLevel : restart
                }
                className="flex-1 rounded-2xl bg-[#ff6b61] px-5 py-3.5 font-black text-white"
              >
                {room.mode === 'solo' && room.level < LEVELS.length
                  ? 'Play next level'
                  : 'Play again'}
              </button>
            </div>
            <button
              onClick={keepPlaying}
              className="mt-3 w-full rounded-2xl bg-[#ecfaf7] px-5 py-3.5 font-black text-[#209c8f]"
            >
              Keep moving pieces
            </button>
          </div>
        </div>
      )}
      {enteringGame && <GameLoadingOverlay />}
    </main>
  )
}

function PuzzleMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" className={`${className} fill-current`}>
      <path d="M5 5h12v4.2a4.8 4.8 0 1 1 6 0V5h12v12h-4.2a4.8 4.8 0 1 0 0 6H35v12H23v-4.2a4.8 4.8 0 1 0-6 0V35H5V23h4.2a4.8 4.8 0 1 0 0-6H5V5Z" />
    </svg>
  )
}

function GameLoadingOverlay() {
  return (
    <div
      className="fixed inset-0 z-[200] grid place-items-center bg-[#fffaf2]/95 p-6 backdrop-blur-md"
      role="status"
      aria-live="polite"
      aria-label="Preparing your puzzle"
    >
      <div className="text-center">
        <div className="flex items-center justify-center gap-2 text-[#ff6b61]">
          {[0, 1, 2].map((index) => (
            <span
              key={index}
              className={`loading-piece loading-piece-${index + 1} grid h-12 w-12 place-items-center rounded-2xl bg-white shadow-lg`}
            >
              <PuzzleMark className="h-7 w-7" />
            </span>
          ))}
        </div>
        <p className="font-display mt-6 text-2xl font-black text-[#293249]">
          Preparing your puzzle
        </p>
        <p className="mt-2 text-sm font-bold text-[#8b909e]">Shuffling every piece into place…</p>
      </div>
    </div>
  )
}

function Logo() {
  return (
    <>
      <span className="grid h-11 w-11 rotate-[-5deg] place-items-center rounded-2xl bg-[#ff6b61] text-white shadow-[0_7px_16px_rgba(255,107,97,.26)]">
        <PuzzleMark />
      </span>
      <span>
        <span className="font-display block text-xl leading-none font-black tracking-[-0.02em] text-[#293249]">
          Puzzly
        </span>
        <span className="mt-1 block text-[9px] leading-none font-black tracking-[0.18em] text-[#9da1ab]">
          PLAY TOGETHER
        </span>
      </span>
    </>
  )
}

function HomeHeader({ onJoin, compact = false }: { onJoin: () => void; compact?: boolean }) {
  return (
    <header className="relative z-30 flex h-[72px] items-center justify-between border-b border-[#eee7dd] bg-[#fffaf2]/90 px-4 backdrop-blur sm:h-[88px] sm:px-6 lg:px-12 xl:px-20">
      <button onClick={compact ? onJoin : undefined} className="flex items-center gap-3 text-left">
        <Logo />
      </button>
      {!compact && (
        <nav className="hidden items-center gap-8 text-sm font-black text-[#73798a] md:flex">
          <a href="#how-it-works" className="transition hover:text-[#ff6b61]">
            How it works
          </a>
          <a href="#levels" className="transition hover:text-[#ff6b61]">
            Levels
          </a>
          <a href="#friends" className="transition hover:text-[#ff6b61]">
            For friends
          </a>
        </nav>
      )}
      <button
        onClick={onJoin}
        className="rounded-xl border border-[#e6dfd5] bg-white px-3.5 py-2.5 text-xs font-black text-[#3e465b] shadow-sm transition hover:border-[#ffb3aa] sm:px-5 sm:text-sm"
      >
        {compact ? 'Leave room' : 'Join a room'}
      </button>
    </header>
  )
}
