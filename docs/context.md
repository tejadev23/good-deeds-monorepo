# Shared context — Good Deeds

The bridge between the two places work happens:
- **Claude chat** (planning, product decisions, naming, launch, marketing)
- **Claude Code in Cursor** (building, in this repo)

## Rules (both sides)
1. **Read this file before starting any task.**
2. **After any task or decision, update it:** move items in *Current state* / *Open items*, add decisions to *Decisions*, and add one dated line to *Log* (newest first). Keep it short — link to other docs instead of copying them.
3. Mark who wrote a log line: `[chat]` or `[cursor]`.
4. If something here contradicts what you were asked to do, stop and ask the user.

---

## Product in one line
A social platform where real people share real good deeds and inspire the next one ("ripples"). Name not final — "Good Deeds" for now. No fake people in production.

## Current state (as of 2026-12-20)
- **Prototype:** live demo at https://tejadev23.github.io/Good-deeds-app/ (repo `Good-deeds-app`, unchanged, kept as showcase).
- **This repo:** pnpm + turbo monorepo — `apps/api` (Express, `/v1`), `apps/web` (Next.js), `packages/database` (Prisma/Postgres), `packages/shared` (zod + DTOs). Flutter app later.
- **Phase 1 (API core):** done, on `main` and GitHub.
- **Phase 2 (web on real data):** done and **merged into `main`** locally (merge d1a5a6e) — NOT pushed yet. See `docs/phase-2.md` (all sections ticked). 42 API tests.
- **Phase 2b (admin + team accounts):** built on branch **`phase-2b`** (not merged, not pushed). Plan and checklist in `docs/phase-2b.md`: A and B done, C done except one real seed run with photos (needs the user's OK — it uploads to Cloudinary). 59 API tests.
- **Phase 3:** challenges, help board, circles backend; go-live. Then Flutter.

## Environments
- **Local:** Homebrew Postgres 16 on 5432 (no Docker), API :4100, web :3100, `pnpm emulators` (Auth emulator :9099, UI :4000). Seed: `pnpm db:seed` (dev only). Dev admin: `admin@gmail.com` / `123456` (emulator only).
- **Staging Firebase:** project `gd-staging-2026` on account vishnu.23ai@gmail.com, free (Spark) plan, no billing. Google + email/password sign-in on. Web app registered.
- **Photos:** Cloudinary cloud `drz16ujly` (shared account with DOTBot — staging only), API key **`gd-stage`** (own key, never use the `dotbot` root key). Account is in **dynamic folder mode** — uploads are signed with `asset_folder` + `public_id_prefix`, never `folder`. Keys only in `apps/api/.env` (git-ignored). Real signed upload verified 2026-12-20 (test asset left at `gd/users/staging-upload-check/deeds/`).

## Decisions
- Phase 2b calls made by cursor (listed in `docs/phase-2b.md`, overrule there):
  - `X-Act-As: <team id>` for acting as team accounts; only writes are logged (reads would flood the log with polling); `/admin` refuses it.
  - Team accounts get placeholder `firebaseUid`/email (`team-<uuid>`, `@team.invalid`) and can never sign in.
  - Admin responses never include emails; admin search accepts an exact email.
  - Admins can't be suspended (remove the role first); team accounts can't be admins.
  - Overview metrics in UTC days; weekly actives = distinct non-team people who posted/commented/liked/saved/followed in 7 days.
  - Seed avatars are scenery photos, not real faces.
- `UploadSignatureDto.params.folder` replaced by `asset_folder` + `public_id_prefix`. OK within `/v1` because the endpoint only exists on the unreleased `phase-2` branch.
- `/v1/admin/reports` now returns `Page<AdminReportDto>`; it keeps every field name the raw rows had except internals (reporter is now a full user summary) and adds a `target` preview. Admin code lives in `apps/api/src/modules/admin/`.
- Firebase only for **sign-in**; photos on **Cloudinary**, uploaded directly by the client with a signature from our API. Firebase Storage not used.
- Staging project uses a neutral ID; production project + domain created only after the name is final.
- Before launch: move Good Deeds to its **own Cloudinary account** and its own Google account/billing; decide database/API hosting then (Cloud SQL+Cloud Run vs cheaper Neon/Supabase).
- Roles: **USER** and **ADMIN** only for now. First admin only via CLI (`pnpm admin:grant`), never from the website. Can't remove the last admin or demote yourself. All admin actions logged.
- **Team accounts** (visible "Team" badge) instead of invented personas. Seed/sample accounts exist only locally/staging.
- A separate live metrics dashboard comes later; build admin endpoints so it can reuse them.
- Out of Phase 2 scope: challenges, help board, activities, badges — hidden in UI, not faked.
- Web runs on port 3100 (xDOT uses 3000). xDOT is the user's work priority; Good Deeds is next.
- Commits authored by `tejadev23 <tejayt28@gmail.com>` only, no co-author lines. Ask before anything touching real accounts or billing.

## Open items (in order)
1. Push `main` to GitHub (user pushes from terminal).
2. User OK → run `pnpm db:seed` once with photos (uploads ~10 Unsplash photos to the staging Cloudinary `gd/users/<seed uid>/…` folders), check, tick the last 2b item.
3. User's browser pass of Phase 2b → merge `phase-2b` into `main`.

## Log (newest first)
- 2026-12-20 [cursor] Phase 2b built on `phase-2b`: admin API (overview, users, roles, suspensions, AdminAction log, `pnpm admin:grant`), web Admin area (Overview/Users/Reports/Activity, confirm on every action), team accounts (`X-Act-As`, Team badge everywhere, post-as picker), seed photos + plain seed names, initials fix. Checked in Chrome on local data. 59 API tests, web build OK. Seed photo upload not run yet (waiting for OK).
- 2026-12-20 [cursor] Checked the rest of the browser pass in Chrome (dev admin): Discover people/deed search, infinite scroll (20 → 33 with temp deeds, removed after), empty states (Following, Saved, Notifications, profile), Google sign-in on the emulator → onboarding. Avatar/cover upload not clicked through (would hit the real Cloudinary; same path as deed photos). Ticked section 4, stopped tracking `tsconfig.tsbuildinfo`, merged `phase-2` into `main` (not pushed). Initials bug left for Phase 2b C.
- 2026-12-20 [chat] User's browser pass (2 accounts, @teja23 and @sira): sign-up, following each other, a deed with a real Cloudinary photo, like, comment, vouch, notifications with unread badge and mark-all-read all worked. Still seen: initials show "M("/"D("/"A(" (planned fix in Phase 2b C). Email-verify banner on the emulator is expected (no real email is sent). Not yet tried: Google sign-in, profile photo change, Discover search, infinite scroll, empty states.
- 2026-12-20 [cursor] Open items 1–2 done on `phase-2`: Cloudinary `asset_folder` + `public_id_prefix` (real staging upload passed the ownership check), `/v1/admin/reports` → `AdminReportDto` with tests. 42 API tests pass. Waiting on the user's browser pass.
- 2026-12-20 [chat] Created this file. Recap: Phase 2 built on `phase-2` (last commit f95474d), open items above; Phase 2b not started.
- 2026-11-30 [chat] Agreed Phase 2b scope (admin + team accounts). Staging Firebase + Cloudinary set up.
- 2026-11-30 [cursor] Phase 2 sections 1–3, 5 done; 38 API tests; work moved to branch `phase-2`.
