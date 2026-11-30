import type { Access, CollectionConfig } from 'payload'

const roomAccess: Access = ({ req }) => {
  if (req.user) return true

  const code = req.headers.get('x-room-code')?.trim().toUpperCase()
  if (!code || !/^[A-Z0-9]{6}$/.test(code)) return false

  return {
    code: {
      equals: code,
    },
  }
}

export const GameRooms: CollectionConfig = {
  slug: 'game-rooms',
  admin: {
    group: 'Puzzle Game',
    useAsTitle: 'code',
    defaultColumns: ['code', 'status', 'level', 'progress', 'updatedAt'],
  },
  access: {
    create: () => true,
    read: roomAccess,
    update: roomAccess,
    delete: ({ req }) => Boolean(req.user),
  },
  fields: [
    {
      name: 'code',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      maxLength: 6,
      validate: (value: unknown) =>
        typeof value === 'string' && /^[A-Z0-9]{6}$/.test(value)
          ? true
          : 'Room codes must contain exactly six letters or numbers.',
      hooks: {
        beforeValidate: [
          ({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value),
        ],
      },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'lobby',
      options: ['lobby', 'playing', 'completed'],
    },
    {
      name: 'mode',
      type: 'select',
      options: [{ label: 'Multiplayer', value: 'multi' }],
      defaultValue: 'multi',
      admin: { position: 'sidebar' },
    },
    {
      name: 'imageId',
      type: 'text',
      maxLength: 24,
      validate: (value: unknown) => {
        if (value === null || value === undefined || value === '') return true
        if (value === 'coast') return true
        return typeof value === 'string' && /^art-(0[2-9]|1[0-9]|2[0-6])$/.test(value)
          ? true
          : 'Choose one of the available puzzle images.'
      },
      admin: { position: 'sidebar' },
    },
    {
      name: 'pieceCount',
      type: 'select',
      options: [
        { label: '24 pieces', value: '24' },
        { label: '50 pieces', value: '50' },
        { label: '80 pieces', value: '80' },
      ],
      defaultValue: '24',
      admin: { position: 'sidebar' },
    },
    {
      name: 'level',
      type: 'number',
      required: true,
      min: 1,
      max: 8,
      defaultValue: 1,
    },
    {
      name: 'hostId',
      type: 'text',
      required: true,
    },
    {
      name: 'players',
      type: 'array',
      required: true,
      minRows: 1,
      maxRows: 8,
      fields: [
        { name: 'playerId', type: 'text', required: true },
        { name: 'name', type: 'text', required: true, maxLength: 24 },
        {
          name: 'color',
          type: 'select',
          required: true,
          options: ['coral', 'violet', 'aqua', 'sun', 'leaf', 'rose'],
        },
        { name: 'score', type: 'number', required: true, min: 0, defaultValue: 0 },
        { name: 'moves', type: 'number', min: 0, defaultValue: 0 },
        { name: 'connected', type: 'checkbox', required: true, defaultValue: true },
        { name: 'lastSeen', type: 'date', required: true },
      ],
    },
    {
      name: 'messages',
      type: 'array',
      maxRows: 100,
      validate: (value: unknown, { siblingData }) => {
        if (value === null || value === undefined) return true
        if (!Array.isArray(value)) return 'Chat messages must be a list.'

        const roomData = siblingData as {
          players?: Array<{ playerId?: unknown; name?: unknown }>
        }
        const players = Array.isArray(roomData.players) ? roomData.players : []
        const valid = value.every((message) => {
          if (!message || typeof message !== 'object') return false
          const candidate = message as { playerId?: unknown; name?: unknown }
          return players.some(
            (player: { playerId?: unknown; name?: unknown }) =>
              player.playerId === candidate.playerId && player.name === candidate.name,
          )
        })
        return valid ? true : 'Every chat message must belong to a player in this room.'
      },
      fields: [
        { name: 'playerId', type: 'text', required: true, maxLength: 64 },
        { name: 'name', type: 'text', required: true, maxLength: 24 },
        { name: 'text', type: 'text', required: true, maxLength: 240 },
        { name: 'createdAt', type: 'date', required: true },
      ],
    },
    {
      name: 'pieces',
      type: 'json',
      required: true,
      validate: (value: unknown) =>
        Array.isArray(value) && value.length > 0 && value.length <= 80
          ? true
          : 'A room must contain between 1 and 80 puzzle pieces.',
    },
    {
      name: 'progress',
      type: 'number',
      required: true,
      min: 0,
      max: 100,
      defaultValue: 0,
    },
    {
      name: 'startedAt',
      type: 'date',
    },
    {
      name: 'completedAt',
      type: 'date',
    },
    {
      name: 'movingPieceId',
      type: 'text',
    },
    {
      name: 'movingBy',
      type: 'text',
      maxLength: 24,
    },
  ],
  timestamps: true,
}
