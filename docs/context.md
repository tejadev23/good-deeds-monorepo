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
- **Phase 2 (web on real data):** built on branch **`phase-2`** — NOT merged, NOT pushed. See `docs/phase-2.md`. Section 4 not ticked until a browser pass.
- **Phase 2b (admin + team accounts):** agreed, not started. Will be written up in `docs/phase-2b.md`.
- **Phase 3:** challenges, help board, circles backend; go-live. Then Flutter.

## Environments
- **Local:** Homebrew Postgres 16 on 5432 (no Docker), API :4100, web :3100, `pnpm emulators` (Auth emulator :9099, UI :4000). Seed: `pnpm db:seed` (dev only). Dev admin: `admin@gmail.com` / `123456` (emulator only).
- **Staging Firebase:** project `gd-staging-2026` on account vishnu.23ai@gmail.com, free (Spark) plan, no billing. Google + email/password sign-in on. Web app registered.
- **Photos:** Cloudinary cloud `drz16ujly` (shared account with DOTBot — staging only), API key **`gd-stage`** (own key, never use the `dotbot` root key). Account is in **dynamic folder mode**. Keys only in `apps/api/.env` (git-ignored). Ping verified OK.

## Decisions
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
1. Cloudinary signed upload → use `asset_folder` + `public_id_prefix` (both `gd/users/<firebaseUid>/<kind>`, both signed) instead of `folder`; keep ownership check; update tests; one real test upload to staging.
2. `/v1/admin/reports` must return a DTO, not raw rows.
3. User's browser pass of Phase 2 → fix findings → tick section 4.
4. Merge `phase-2` into `main`, push to GitHub (user pushes from terminal).
5. Phase 2b: write `docs/phase-2b.md`, then build (admin area, roles, AdminAction log, team accounts, seed photos, initials fix).

## Log (newest first)
- 2026-12-20 [chat] Created this file. Recap: Phase 2 built on `phase-2` (last commit f95474d), open items above; Phase 2b not started.
- 2026-11-30 [chat] Agreed Phase 2b scope (admin + team accounts). Staging Firebase + Cloudinary set up.
- 2026-11-30 [cursor] Phase 2 sections 1–3, 5 done; 38 API tests; work moved to branch `phase-2`.
