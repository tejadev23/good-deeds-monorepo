# Good Deeds

A social platform where real people share real good deeds — and inspire the next one.

This repo holds everything: the web app, the API, the database schema, and (later) the Flutter mobile app.

```
apps/
  web/        Next.js web app
  api/        Express REST API (/v1) — used by web and mobile
packages/
  database/   Prisma schema, migrations, client
  shared/     Validation schemas + API types shared by web and API
```

Production (set up later): Firebase Auth, Cloud SQL Postgres, Cloud Run (API), Firebase Hosting (web), Cloudinary (photos).
Locally everything runs on your Mac: Postgres (Homebrew or Docker) and the Firebase Auth emulator — no cloud account needed.
Only photo uploads talk to the internet: they go straight from the browser to the Cloudinary staging cloud.

## First-time setup

You need **Node 22**, **pnpm 10** (`corepack enable`), **Postgres 16**, and the **Firebase CLI** (`npm i -g firebase-tools`, needs Java 21: `brew install openjdk@21` — `pnpm dev` finds Homebrew's Java on its own).

Postgres either way:

- **Docker:** `pnpm db:up` starts Postgres (and Mailpit, a local email inbox) from `docker-compose.yml`.
- **Homebrew** (`brew install postgresql@16 && brew services start postgresql@16`), then create the user and databases once:

  ```bash
  psql postgres -c "CREATE ROLE gooddeeds LOGIN PASSWORD 'gooddeeds' CREATEDB"
  createdb -O gooddeeds gooddeeds
  createdb -O gooddeeds gooddeeds_test
  ```

The web app runs on port **3100** so it doesn't clash with other projects on 3000.

```bash
pnpm install

# 1. Env files
cp apps/api/.env.example apps/api/.env
cp packages/database/.env.example packages/database/.env
cp apps/web/.env.example apps/web/.env.local   # optional: without it the web app uses the local API and Auth emulator

# 2. Start Postgres (skip if you use Homebrew Postgres)
pnpm db:up

# 3. Apply the migrations
pnpm db:migrate
```

### Environment variables

| File | Variable | What |
| --- | --- | --- |
| `apps/api/.env` | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Staging Cloudinary credentials (ask the team; never commit them). Without them everything works except photo uploads (`POST /v1/uploads/sign` answers 503). |
| `apps/web/.env.local` | `NEXT_PUBLIC_API_URL` | API base, default `http://localhost:4100/v1` |
| | `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `_API_KEY`, `_AUTH_DOMAIN`, `_APP_ID` | Firebase web config. The `demo-good-deeds` defaults are emulator-only. |
| | `NEXT_PUBLIC_USE_FIREBASE_EMULATORS` | Sign in against the local Auth emulator. Defaults to on for `demo-` project ids, off otherwise |
| | `NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL` | Default `http://127.0.0.1:9099` |

## Every day

```bash
pnpm db:up          # Postgres, only if you use Docker (Homebrew Postgres is already running)
pnpm dev            # Auth emulator on :9099 (UI :4000), API on :4100, web on :3100
```

`pnpm dev` waits for the Auth emulator, then starts the API and the web app. **Ctrl+C once** stops all three and
saves the emulator's accounts to `.firebase-data`, so you can sign in again next time. Wait for it to finish:
a second Ctrl+C, or closing the terminal early, can lose accounts created since the last clean stop.

To run the parts separately (for example against a real Firebase project): `pnpm emulators` starts only the Auth
emulator, and `pnpm dev:apps` only the API and web. Don't run `pnpm emulators` next to `pnpm dev`; they use the same ports.

Want something to look at? With `pnpm dev` running in another terminal, `pnpm db:seed` adds four dev accounts with deeds,
follows and comments (sign in as `seed_meera@seed.gooddeeds.test`, password `goodseed123`), plus an admin,
`admin@gmail.com` / `123456`. It only ever runs against a local database and the emulator.
If `apps/api/.env` has Cloudinary keys, the seed also puts sample photos (free-licence Unsplash) into the seed
people's Cloudinary folders. That uploads to that Cloudinary account; use `pnpm db:seed --no-photos` to skip it.

### Admins

The first admin is made from a terminal: `pnpm admin:grant <email>` (the person must have signed in once). It
works against whatever `DATABASE_URL` points at and prints the host first. After that, admins manage roles,
suspensions, reports and team accounts from **Admin** in the web app; every action lands in the activity log.

Signing up with email on the emulator doesn't send real email: the verification and password-reset links
appear in the `pnpm dev` terminal and in the emulator UI under **Authentication**. "Continue with
Google" opens the emulator's fake account picker.

Useful URLs:

| What                    | URL                          |
| ----------------------- | ---------------------------- |
| Web app                 | http://localhost:3100        |
| API health              | http://localhost:4100/health |
| Firebase emulator UI    | http://localhost:4000        |
| Database browser        | `pnpm db:studio`             |

## Tests

```bash
pnpm test           # API integration tests against the gooddeeds_test database
pnpm typecheck
```

The test database is created automatically by Docker the first time Postgres starts. If your Postgres volume already existed, create it once: `docker exec good-deeds-postgres createdb -U gooddeeds gooddeeds_test`.

## Try the API by hand

```bash
# Create a user in the Auth emulator and get a token
TOKEN=$(curl -s -X POST "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo" \
  -H 'content-type: application/json' \
  -d '{"email":"me@example.com","password":"secret123","returnSecureToken":true}' | jq -r .idToken)

curl -H "Authorization: Bearer $TOKEN" localhost:4100/v1/me
curl -H "Authorization: Bearer $TOKEN" -H 'content-type: application/json' \
  -X POST localhost:4100/v1/me/onboarding -d '{"username":"my_name","name":"Me"}'
```

Full endpoint list: [docs/api.md](docs/api.md).

## Status

- ✅ Phase 0 — workspace, local services, schema for the full product
- ✅ Phase 1 — API core: auth, onboarding, profiles, follows, vouches, blocks, deeds, feed, ripples, likes, saves, "I was there", comments, notifications, reports + moderation
- ✅ Phase 2 — web app on the real API (Firebase sign-in, Cloudinary photo uploads, no demo data) — see [docs/phase-2.md](docs/phase-2.md)
- ✅ Phase 2b — admin area and team accounts — see [docs/phase-2b.md](docs/phase-2b.md)
- 🚧 First online version (staging) on Vercel and Neon — see [docs/deploy.md](docs/deploy.md)
- ⏳ Phase 3 — challenges, help board, circles endpoints; Cloud setup and first deploy
- ⏳ Phase 4 — Flutter app
