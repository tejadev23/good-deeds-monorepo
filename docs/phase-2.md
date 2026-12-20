# Phase 2 — Web app on the real backend

Goal: a real person can open the web app locally, sign up, set up a profile, post a deed with photos,
follow people, like/comment/save, and get notifications — all stored in Postgres through `apps/api`.
No demo data anywhere. Everything runs locally (Postgres + Firebase emulators + Cloudinary staging).

Read `CLAUDE.md` first (conventions) and `docs/api.md` (current endpoints).

## Decisions already made

- **Auth:** Firebase Auth — Google + email/password. Locally the Auth emulator; staging project is `gd-staging-2026` (free plan, Google + email/password enabled, web app registered).
- **Photos:** Cloudinary, not Firebase Storage. Staging cloud `drz16ujly`, API key `gd-stage` (values in `apps/api/.env`, never in git). Clients upload **directly to Cloudinary using a signature from our API**; the API then receives `{ storagePath: <public_id>, url, width, height }`.
- **Web port 3100**, API port 4100.
- **Out of scope for Phase 2:** challenges, help board, community activities, circles, recognition badges. Hide them in the UI (remove nav entries/sections) until Phase 3 builds their endpoints. Don't fake them.
- Commits authored by `tejadev23 <tejayt28@gmail.com>` only, no co-author lines.

## Work list

### 1. API additions (`apps/api`, with tests)
- [x] `POST /v1/uploads/sign` (member) → Cloudinary signed upload params: `asset_folder` + `public_id_prefix` `gd/users/<firebaseUid>/<kind>` (dynamic folder mode — no `folder`) where kind ∈ `deeds|avatar|cover`, timestamp, signature, api_key, cloud_name, allowed formats (jpg, png, webp, heic), max file size. Add `CLOUDINARY_*` to `config/env.ts` + `.env.example`.
- [x] Update deed image ownership check to the new folder prefix (`gd/users/<firebaseUid>/`) and accept Cloudinary `res.cloudinary.com/<cloud>/` URLs only.
- [x] `GET /v1/users?q=` — search onboarded people by username/name (for Discover).
- [x] `GET /v1/users/suggested` — a few people to follow (most deeds in last 30 days, excluding already-followed / self / blocked).
- [x] Profile avatar/cover via `PATCH /v1/me` using upload results (validate same prefix rules).
- [x] Optional: `GET /v1/deeds?sort=trending` (likes+comments in last 7 days) for Discover.

### 2. Web: Firebase + API client (`apps/web`)
- [x] `src/lib/firebase.ts` — init from `NEXT_PUBLIC_FIREBASE_*`; connect to emulators when `NEXT_PUBLIC_USE_FIREBASE_EMULATORS=true`.
- [x] `src/services/api/` — `http.ts` (base URL, attaches fresh ID token, maps `{ error }` bodies to typed errors, retries once on 401 after token refresh) + one file per contract.
- [x] Rework `services/contracts.ts` around `@repo/shared` DTOs and **cursor pagination** (the prototype loads "everything"; the real API returns `Page<T>`). Stores and hooks follow.
- [x] Delete `src/services/mock`, `src/data/seed`, demo accounts config and the "reset demo" action.

### 3. Web: auth & onboarding
- [x] Sign-in / sign-up page: Google button, email + password, forgot password, show verification state.
- [x] Onboarding page after first sign-in: username (live availability check), name, location, interests → `POST /v1/me/onboarding`.
- [x] Route guard: signed-out → sign-in; signed-in but not onboarded → onboarding.
- [x] Session restore on load, sign out.

### 4. Web: features on real data
- [x] Feed: All / Following tabs, category filter, infinite scroll.
- [x] Create deed: photos (resize/compress client-side before upload, up to 4), category, date, location, "inspired by" (ripple) link.
- [x] Deed page: images (Cloudinary `f_auto,q_auto,w_…` URLs), like/save/"I was there", comments, ripples list, delete own deed, report.
- [x] Profile: stats, deeds, follow/unfollow, vouch, block, followers/following lists, edit profile with avatar/cover upload. _(Avatar/cover not clicked through in the browser — same signed upload as deed photos, which was; `PATCH /me` ownership check covered by tests.)_
- [x] Saved page, Notifications page (unread badge in nav, mark read / read all).
- [x] Discover: search people + deeds, suggested people, trending deeds.
- [x] Empty states everywhere (a brand-new app has no deeds — make that feel inviting, not broken).

### 5. Dev experience
- [x] `pnpm db:seed` — dev-only script that creates a few emulator users + deeds so local testing isn't empty. Never runs in production.
- [x] README: how to run all three (db, emulators, dev) and the new env vars for web.

## Done when
- `pnpm typecheck`, `pnpm test`, `pnpm --filter @repo/web build` pass.
- Manually, with emulators: sign up with email → onboard → post a deed with 2 photos → second account follows, likes, comments → first account sees notifications. Same with Google sign-in on the emulator.
- No file in `apps/web/src` imports from mock or seed data.
