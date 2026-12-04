import type { Access, CollectionConfig } from 'payload'
import { APIError } from 'payload'

/**
 * One row per room *revision* that a server has claimed the right to write.
 *
 * Vercel runs several serverless instances, so an in-process mutex cannot stop
 * two of them from applying an action to the same room revision. `key` is
 * unique (`<roomId>:<revision>`), which makes "create the marker" an atomic
 * compare-and-swap: exactly one instance can write revision N + 1. Every other
 * instance re-reads the room and retries on the next revision.
 *
 * The collection is operational plumbing, so it stays out of the admin nav.
 */
const roomCode = (req: { headers?: Headers }) =>
  req.headers?.get('x-room-code')?.trim().toUpperCase() || ''

const commitAccess: Access = ({ req }) => {
  if (req.user) return true

  const code = roomCode(req)
  if (!/^[A-Z0-9]{6}$/.test(code)) return false

  return {
    code: {
      equals: code,
    },
  }
}

export const GameRoomCommits: CollectionConfig = {
  slug: 'game-room-commits',
  admin: {
    group: 'Puzzle Game',
    hidden: true,
  },
  access: {
    create: () => true,
    read: commitAccess,
    update: () => false,
    delete: commitAccess,
  },
  hooks: {
    beforeValidate: [
      ({ data, req }) => {
        if (req.user) return data

        const code = roomCode(req)
        const submitted = (data as { code?: unknown } | undefined)?.code
        if (!code || submitted !== code) {
          throw new APIError('A valid room code is required.', 403)
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'code', type: 'text', required: true, maxLength: 6, index: true },
    { name: 'roomId', type: 'text', required: true, maxLength: 64, index: true },
    { name: 'revision', type: 'number', required: true, min: 0, index: true },
    { name: 'key', type: 'text', required: true, unique: true, maxLength: 128 },
  ],
  timestamps: true,
  // These markers are short-lived locks; keeping their history would defeat
  // the pruning below and add a write to every action.
  versions: false,
}
