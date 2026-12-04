# Puzzly

Real-time collaborative jigsaw puzzles for the web — 26 progressive solo levels that work offline, plus private rooms for up to eight players solving one shared board.

![Next.js](https://img.shields.io/badge/Next.js-16.4.6-000000?logo=nextdotjs&logoColor=white)
![Payload CMS](https://img.shields.io/badge/Payload-4.0.0--beta.11-2A2A2A)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)

---

## Overview

Puzzly is a Next.js application backed by Payload CMS and PostgreSQL. Solo play runs entirely in the browser and is cached by a service worker for offline use. Multiplayer is server-authoritative: every move, snap, chat message, and score change is applied by the server to a single room document, then broadcast to the other players through short polling.

The app is designed for serverless hosting. Several Vercel lambda instances can serve the same room at once without losing writes, because every state transition must first claim a unique per-room revision in the database.

## Features

- **Solo mode** — 26 levels with increasing piece counts, progress saved in `localStorage`, playable offline after the first visit.
- **Multiplayer rooms** — private six-character room codes, invite links, host controls, and up to 8 players per room.
- **Shared board** — the server generates the puzzle layout at start/restart, so every player sees identical pieces.
- **Live collaboration** — piece movement, group snapping, progress, score, presence, and chat stay in sync.
- **Resilient sessions** — players keep their identity across refreshes and network hiccups; disconnects expire after 25 seconds.
- **No lost updates** — concurrent actions merge instead of overwriting, even across separate serverless instances.
- **Admin panel** — Payload admin at `/admin` for room operations; public access is limited by the room code.

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack) |
| UI | React 19, Tailwind CSS 4 |
| CMS / API | Payload 4 |
| Database | PostgreSQL (Neon in production) |
| Language | TypeScript 6 |
| Runtime | Node.js 22.18+ (24.x recommended) |

## Architecture

```mermaid
flowchart LR
  A[Player A] -->|POST action| API[Next.js action route]
  B[Player B] -->|poll every 1s| API
  API --> R[Shared reducer]
  R --> CAS{game-room-commits<br/>unique revision key}
  CAS -->|claim won| DB[(PostgreSQL)]
  CAS -->|claim lost| R
  DB --> API
```

### Server-authoritative rooms

Clients never upload a whole room. They send small actions such as `move`, `settle`, `chat`, or `join`, and the server applies them with a pure reducer that is shared with the browser (`src/lib/game-room-state.ts`). This is what makes two simultaneous actions merge instead of clobbering each other.

### Cross-instance concurrency

A Payload document is a single row, so every action is a read–modify–write. Two safeguards protect it:

1. **In-process mutex** — actions that hit the same instance are serialized.
2. **Compare-and-swap** — before writing revision `N + 1`, an instance must create a `game-room-commits` row whose unique key is `<roomId>:<revision>`. Only the winner may write. Losers re-read and retry (up to 12 attempts with 50–150 ms jitter).

Because the unique index lives in PostgreSQL, the guarantee holds across any number of lambdas. Stale claims are reclaimed after 20 seconds, and markers are pruned by age.

### Realtime model

| Behavior | Value |
| --- | --- |
| Room polling | 1 second |
| Heartbeat | ~8 seconds |
| Online window | 25 seconds |
| Piece counts | 24, 50, 80 |
| Room capacity | 8 players |

Incoming snapshots are deferred while a player is dragging, so a remote update cannot yank a piece out of their hand; the deferred state is applied on drop.

## Getting started

### Prerequisites

- Node.js **22.18+** (24.x recommended)
- npm
- A PostgreSQL database — [Neon](https://neon.tech) is the intended provider

### Installation

```bash
npm install
cp .env.example .env.local
```

### Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URI` | Yes | PostgreSQL connection string. Use Neon's **pooled** endpoint (host contains `-pooler`) and keep `sslmode=require`. |
| `PAYLOAD_SECRET` | Yes | Long random value used to sign admin sessions and tokens. |
| `NEXT_PUBLIC_SITE_URL` | Yes | Public origin of the app, e.g. `http://localhost:3000` or your Vercel domain. Public by design. |

Generate a secret with:

```bash
openssl rand -base64 32
```

Never commit real credentials. `.env*` files are git-ignored; only `.env.example` is tracked.

### Run locally

```bash
npm run dev
```

- Game: <http://localhost:3000>
- Admin: <http://localhost:3000/admin>

The first visit to `/admin` shows a one-time “create first user” form. Once an admin exists, public admin creation is closed.

In development Payload keeps the schema in sync automatically (`push: true`). Production never pushes schema; it applies the migrations committed in `src/migrations`.

### Testing multiplayer locally

Open the app in two browsers — or one normal and one private window:

1. Host multiplayer, enter a name, and create the room.
2. Open the invite link in the second browser and join.
3. Start the puzzle and confirm that moves, snaps, chat, scores, and the completion modal appear in both windows.

With `DATABASE_URI` set, local development uses the same Postgres code path as production.

## Database and migrations

Schema changes are versioned and applied during deployment.

```bash
# create a migration after changing a collection
npm run migrate:create -- add_some_field

# apply pending migrations manually
npm run migrate
```

Commit the generated files in `src/migrations`. The next deploy applies them before building. Do not run `migrate:create` against a production database, and do not enable `push` in production.

Current collections:

| Collection | Purpose |
| --- | --- |
| `admins` | Payload admin users (CMS access only). |
| `game-rooms` | Live room state: players, messages, pieces, revision, timers. |
| `game-room-commits` | Operational compare-and-swap markers per room revision. Hidden from the admin nav. |

Both game collections disable version history: rooms are live state, and a version row per move would double every write.

## Deployment

This codebase is the deployable app. In the `P-U-Z-Z-L-E` repository it lives on the **`vercel-app`** branch; the `main` branch is a separate Figma Make project and must not be deployed to Vercel.

### 1. Create the database

1. Create a project at <https://neon.tech>.
2. Copy the **pooled** connection string from **Connection Details**.
3. Keep `sslmode=require` in the URL.

### 2. Import the project

1. In Vercel, choose **Add New → Project** and import the repository.
2. Set **Settings → Git → Production Branch** to `vercel-app`.
3. Framework preset: **Next.js** (detected automatically).
4. Node.js version: **24.x**.

### 3. Configure environment variables

Add these for **Production**:

```text
DATABASE_URI          = postgresql://...-pooler...neon.tech/neondb?sslmode=require
PAYLOAD_SECRET        = <long random value>
NEXT_PUBLIC_SITE_URL  = https://your-project.vercel.app
```

### 4. Skip builds for the other branch

Only `vercel-app` is deployable. Under **Settings → Build and Deployment → Ignored Build Step**, choose **Custom** and use:

```bash
# Vercel exit codes are inverted: 0 skips the build, 1 builds.
if [ "$VERCEL_GIT_COMMIT_REF" = "vercel-app" ]; then exit 1; else exit 0; fi
```

Without this, pushes to `main` create preview deployments that fail.

### 5. Deploy

Vercel runs `npm run vercel-build`, which applies Payload migrations and then builds Next.js:

```json
"vercel-build": "payload migrate && next build"
```

`DATABASE_URI` must be present before the first build, because the Payload config fails fast without it.

After deployment, open `https://your-project.vercel.app/admin` once to create the admin user, then create a room and join from another device.

If you change the domain, update `NEXT_PUBLIC_SITE_URL` and redeploy.

### Preview deployments

The ignore step above means only `vercel-app` builds. If you later enable previews — for example for pull requests — give them a separate Neon branch and scope `DATABASE_URI` to Production, so previews don't share rooms or race the migration step.

## API reference

Reading or acting on a room requires the room code in an `x-room-code` header. Payload enforces it as an access rule; without it the API answers `403`. Creating a room is open, so a new visitor can start one.

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/game-rooms` | Create a room. |
| `GET` | `/api/game-rooms?where[code][equals]=CODE&limit=1` | Look up a room by code. |
| `GET` | `/api/game-rooms/:id` | Read the latest room snapshot. |
| `POST` | `/api/game-rooms/:id/actions` | Apply one action to the room. |

### Actions

```json
{ "type": "join", "playerId": "…", "name": "Alex" }
{ "type": "move", "playerId": "…", "group": 3, "anchorId": 12, "x": 240, "y": 180 }
{ "type": "settle", "playerId": "…", "pieces": [ … ] }
{ "type": "chat", "playerId": "…", "text": "Nice one!" }
```

Supported types: `join`, `leave`, `heartbeat`, `start`, `move`, `settle`, `chat`, `restart`, `keep-playing`.

Action responses are `{ "doc": <room> }`. `GET /api/game-rooms/:id` returns the room document directly. Errors are JSON:

| Status | Meaning |
| --- | --- |
| `400` | Malformed action, invalid room code, or invalid room data. |
| `403` | Not a room member, or missing/wrong `x-room-code`. |
| `404` | Room not found. |
| `409` | Room full, stale puzzle session, or conflicting action. |
| `503` | Room is busy after retries, or the database is unreachable. |

## Project structure

```text
src/
  app/
    (frontend)/              Game UI and the room API
      api/game-rooms/        List, read, and action endpoints
    (payload)/               Payload admin, REST, and GraphQL (generated)
  collections/
    Admins.ts                Admin users
    GameRooms.ts             Room documents and access rules
    GameRoomCommits.ts       Compare-and-swap markers
  components/
    PuzzleGame.tsx           Board, dialogs, drag/snap, sync loop
  lib/
    game-room-state.ts       Shared room model and reducer
    game-room-commit.ts      Read → reduce → claim → write loop
    game-room-service.ts     Payload store adapter and error mapping
    game-room-routes.ts      In-process Payload REST forwarding
  migrations/                Committed SQL migrations
public/
  images/                    Puzzle artwork
  sw.js                      Offline service worker
```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server. |
| `npm run build` | Build Next.js. |
| `npm run vercel-build` | Apply migrations, then build (used by Vercel). |
| `npm run start` | Serve a production build. |
| `npm run migrate` | Apply pending migrations. |
| `npm run migrate:create` | Generate a migration from the current schema. |
| `npm run generate:types` | Regenerate `src/payload-types.ts`. |
| `npm run generate:importmap` | Regenerate the admin import map. |
| `npm run payload` | Run the Payload CLI. |

## Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| Build fails with `DATABASE_URI is required` | Add the environment variable in Vercel before deploying. |
| Build fails with `FigmaEnvironmentError` | The wrong branch was deployed. Use `vercel-app`, not `main`. |
| API returns `503` “server is not available” | Payload could not reach PostgreSQL. Check `DATABASE_URI`, SSL mode, and Neon status. |
| API returns `403` | The request is missing the `x-room-code` header or the code does not match the room. |
| API returns `503` “The room is busy.” | Heavy contention exhausted the 12 retries. Retry the action; normal play does not reach this. |
| First page load is slow | Neon may be waking from idle; subsequent requests are fast. |
| Admin login fails with database errors | The migration step did not run. Run `npm run migrate` against the database. |

## Notes

- Use the pooled Neon endpoint on Vercel; direct connections can exhaust Neon's connection limit when several lambdas start together.
- Puzzle artwork ships in `public/images`; this app does not use Payload uploads.
- `game-room-commits` is internal plumbing and intentionally hidden from the admin nav.

## License

Private project. All rights reserved.
