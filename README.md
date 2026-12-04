# Puzzly — Vercel + Neon deployment

A standalone copy of the Puzzly jigsaw game that runs on **Vercel** with a
**Neon Postgres** database. Unlike the Figma Make project, this app owns its
Payload config, so it can point at any Postgres database.

Multiplayer is server-authoritative:

- players send small actions (`join`, `move`, `settle`, `chat`, ...),
- the server merges each action into the latest room state,
- a unique `game-room-commits` row per room revision acts as an atomic
  compare-and-swap, so multiple Vercel lambdas cannot overwrite each other.

Solo play is unchanged and still works offline via the service worker.

## 1. Create the Neon database

1. Create a project at <https://neon.tech>.
2. Open **Connection Details** and copy the **pooled** connection string
   (the host contains `-pooler`). Keep `sslmode=require`.
3. Keep it somewhere safe. Do not paste it into chat or commit it.

## 2. Run locally

```bash
npm install
cp .env.example .env.local
```

Fill in `.env.local`:

```bash
DATABASE_URI="postgresql://...-pooler...neon.tech/neondb?sslmode=require"
PAYLOAD_SECRET="<long random string>"
NEXT_PUBLIC_SITE_URL="http://localhost:3000"
```

Generate the secret with:

```bash
openssl rand -base64 32
```

Then:

```bash
npm run dev
```

- Game: <http://localhost:3000>
- Admin: <http://localhost:3000/admin> — create the first admin user here.
  After the first admin exists, public admin creation is closed.

On first startup in development Payload creates the tables in Neon (`push: true`
in `src/payload.config.ts`). Production never pushes schema; it applies the
committed migrations in `src/migrations` during the build.

### Testing multiplayer locally

Open the site in two different browsers (or one normal + one private window):

1. Host multiplayer, choose a name, create the room.
2. Copy the invite link into the second browser and join.
3. Start the puzzle. Moves, snaps, chat, scores, and the completion modal should
   appear in both windows.

When `DATABASE_URI` is set, local development uses the same Postgres/Payload
path as production, so concurrency behaves the same way.

## 3. Deploy to Vercel

1. Push this folder to a GitHub repository.
2. In Vercel: **Add New → Project**, import the repo.
3. Framework preset: **Next.js** (detected automatically).
4. Node.js version: **24.x** recommended (22.18+ also works).
5. Add the environment variables for **Production** (and Preview if you want):

   ```text
   DATABASE_URI          = pooled Neon connection string
   PAYLOAD_SECRET        = the same long random value
   NEXT_PUBLIC_SITE_URL  = https://your-project.vercel.app
   ```

6. Deploy. Vercel runs `npm run vercel-build`, which applies the committed
   Payload migrations (`payload migrate`) and then builds the app. The build
   needs `DATABASE_URI` to be set, so add it before the first deploy.
7. Open `https://your-project.vercel.app/admin` and create the first admin.
8. Open the game, create a room, and join from another device.

If you change the production domain, update `NEXT_PUBLIC_SITE_URL` and
redeploy so the admin panel uses the right origin.

### Changing the schema later

```bash
npx payload migrate:create add_some_field
```

Commit the new files in `src/migrations`; the next deploy applies them. Do not
run `payload migrate:create` against a production database, and do not enable
`push` for production.

## Notes

- Use the **pooled** Neon URL on Vercel. Direct connections can hit Neon's
  connection limit when several lambdas start at once.
- Neon's free tier may sleep after inactivity; the first request can take a
  couple of seconds while it wakes.
- Preview deployments run `vercel-build` too. Give them their own Neon branch
  (or scope `DATABASE_URI` to Production only) so previews don't share the
  production rooms or race the migration step.
- Rooms are ordinary Payload documents (`game-rooms`). The `game-room-commits`
  collection is operational plumbing and is hidden from the admin nav.
- Both collections disable version history: rooms are live state, and a version
  row per move would double every write. Use `versions: true` only if you need
  an audit trail.
- Uploads are not used; all puzzle art ships in `public/images`.
