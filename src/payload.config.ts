import { postgresAdapter } from '@payloadcms/db-postgres'
import { en } from '@payloadcms/translations/languages/en'
import { buildConfig } from 'payload'
import path from 'path'
import { fileURLToPath } from 'url'

import { Admins } from './collections/Admins'
import { GameRoomCommits } from './collections/GameRoomCommits'
import { GameRooms } from './collections/GameRooms'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const databaseURI = process.env.DATABASE_URI
const secret = process.env.PAYLOAD_SECRET

if (!databaseURI) {
  throw new Error(
    'DATABASE_URI is required. Add the pooled Neon connection string to your environment.',
  )
}

if (!secret) {
  throw new Error(
    'PAYLOAD_SECRET is required. Generate a long random value (for example `openssl rand -base64 32`).',
  )
}

export default buildConfig({
  admin: {
    user: Admins.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  i18n: {
    fallbackLanguage: 'en',
    supportedLanguages: { en },
  },
  collections: [Admins, GameRooms, GameRoomCommits],
  secret,
  serverURL: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  db: postgresAdapter({
    pool: {
      connectionString: databaseURI,
    },
    // This app has no migration pipeline. Let Payload create and update the
    // small schema on startup. Once the tables exist you can switch this off
    // and manage schema changes with `payload migrate`.
    push: true,
  }),
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
})
