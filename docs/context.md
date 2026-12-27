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

## Current state (as of 2026-12-27)
- **Prototype:** live demo at https://tejadev23.github.io/Good-deeds-app/ (repo `Good-deeds-app`, unchanged, kept as showcase).
- **This repo:** pnpm + turbo monorepo — `apps/api` (Express, `/v1`), `apps/web` (Next.js), `packages/database` (Prisma/Postgres), `packages/shared` (zod + DTOs). Flutter app later.
- **Phase 1 (API core):** done, on `main` and GitHub.
- **Phase 2 (web on real data):** done and **merged into `main`** (merge d1a5a6e) and on GitHub. See `docs/phase-2.md` (all sections ticked). 42 API tests.
- **Phase 2b (admin + team accounts):** done, browser-tested and **merged into `main`** and on GitHub. See `docs/phase-2b.md` (all ticked). 59 API tests.
- **First online version (staging):** **live since 2026-12-27** at https://gdeeds.vercel.app (API: https://good-deeds-staging-api.vercel.app). Vercel Hobby + Neon Free, both in Singapore; deploys on every push to `main`. Steps in `docs/deploy.md`.
- **Phase 3 (not started):** challenges, help board, circles backend; go-live. Then Flutter.

## Environments
- **Local:** Homebrew Postgres 16 on 5432 (no Docker), **`pnpm dev` starts the Auth emulator (:9099, UI :4000), API (:4100) and web (:3100) together; Ctrl+C once stops all three and saves the emulator accounts.** `pnpm dev:apps` = API + web only, `pnpm emulators` = emulator only. Seed: `pnpm db:seed` (dev only). Dev admin: `admin@gmail.com` / `123456` (emulator only).
- **Staging Firebase:** project `gd-staging-2026` on account vishnu.23ai@gmail.com, free (Spark) plan, no billing. Google + email/password sign-in on. Web app registered.
- **Photos:** Cloudinary cloud `drz16ujly` (shared account with DOTBot — staging only), API key **`gd-stage`** (own key, never use the `dotbot` root key). Account is in **dynamic folder mode** — uploads are signed with `asset_folder` + `public_id_prefix`, never `folder`. Keys only in `apps/api/.env` (git-ignored). Real signed upload verified 2026-12-20 (test asset left at `gd/users/staging-upload-check/deeds/`).

## Decisions
- User wants the first version on **Vercel, free plan only**. Cursor's proposal: API on Vercel too, database on Neon Free (Singapore), staging Firebase and Cloudinary for now. (The planning chat's Vercel discussion wasn't recorded here; correct this if it decided otherwise.)
- Suspended accounts get `403` with code `account_suspended` (`ACCOUNT_SUSPENDED` in `@repo/shared`); clients leave the app and show a "suspended" screen at once. Mobile should do the same.
- **End-to-end browser testing is done by Claude Code in Cursor**, not the user. Test each finished phase in the browser on local data, fix what breaks, and log what was and wasn't checked. The user only takes a final look.
- Phase 2b calls made by cursor (listed in `docs/phase-2b.md`, overrule there):
  - `X-Act-As: <team id>` for acting as team accounts; only writes are logged (reads would flood the log with polling); `/admin` refuses it.
  - Team accounts get placeholder `firebaseUid`/email (`team-<uuid>`, `@team.invalid`) and can never sign in.
  - Admin responses never include emails; admin search accepts an exact email.
  - Admins can't be suspended (remove the role first); team accounts can't be admins.
  - Overview metrics in UTC days; weekly actives = distinct non-team people who posted/commented/liked/saved/followed in 7 days.
  - Seed avatars are scenery photos, not real faces.
- `UploadSignatureDto.params.folder` replaced by `asset_folder` + `public_id_prefix`. OK within `/v1` because the endpoint only exists on the unreleased `phase-2` branch.
- `/v1/admin/reports` now returns `Page<AdminReportDto>`; it keeps every field name the raw rows had except internals (reporter is now a full user summary) and adds a `target` preview. Admin code lives in `apps/api/src/modules/admin/`.
- Photo folders use our own user id (`gd/users/<user id>/`), not the Firebase uid, because photo URLs are public. Cloudinary converts every upload to a JPEG before storing it (signed `transformation`), so originals with GPS data are never published. Mobile must send `params` unchanged.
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
1. Live site: push and deploy `main` (photo privacy fix), then cursor finishes the signed-in test: photo upload again, team post, follow, report, suspend, sign out. Then clean up: delete "Test deed, please ignore", remove @vishnu's test cover, suspend `@test_team`.
2. Local emulator accounts for @teja23, @sira and @test are gone (never saved by an old unclean stop), but their rows are still in the local DB, so signing up again with the same email fails. Decide: recreate the logins or delete the rows.
3. Plan Phase 3 (planning chat).

## Log (newest first)
- 2026-12-27 [cursor] Live test, signed in as @vishnu (now admin, set through Vercel's query page and logged). **Worked:** Google sign-in, onboarding, deed with a JPG and a HEIC photo, like, save, comment, cover photo, saved/discover/notifications/profile, admin overview/users/activity, creating a team account. **Fixed, not deployed yet:** HEIC originals were public with their GPS data; photo URLs contained the Firebase uid; HEIC preview showed a broken image; stalled API reads left pages loading (now retried once). **Seen:** connections from the user's network to Vercel sometimes stall, static files included; Google, Cloudflare and GitHub didn't. Cursor's timing tests then made Vercel's attack protection challenge that address, which paused the test. Don't load-test the live site.
- 2026-12-27 [cursor] First version deployed: Vercel projects `good-deeds-staging` (web, short address gdeeds.vercel.app) and `good-deeds-staging-api`, Neon `good-deeds-staging-db`. Checked signed out: pages load, API and database answer, other origins and made-up tokens refused. Signed-in testing still to do.
- 2026-12-27 [cursor] Prepared the Vercel deploy: API bundled into one function (`apps/api/tsup.vercel.config.ts`), migrations run on production builds, guards against emulator/missing settings, ACT_AS log now written before the response ends (serverless could lose it). Bundle tested locally in production mode; 59 API tests pass. Nothing deployed yet.
- 2026-12-27 [cursor] Phase 2b browser-tested in Chrome on local data, then merged into `main`. **Passed:** `pnpm admin:grant` → Admin nav; grant/remove admin; self-demotion and last-admin removal refused; suspend/restore; report → hide deed; team account created and a deed with a photo posted as it, with Team badge; all of it in Activity. Normal user: no Admin nav, all 4 admin pages redirect to the feed, admin API answers 403. Suspended user: refused at sign-in, by URL and on every API call. Profile photo and cover change, and cover removal, work. Seed photos (6 deeds, 4 avatars) all load. **Fixed:** someone suspended while signed in stayed in the app with error messages (now a suspended screen); activity log lost names of deleted accounts and had odd wording. **Not checked:** the "last admin" count check on its own (you can only reach it in a race; self-demotion is refused first), HEIC photos, phone-size layout of the admin pages, real (non-emulator) Firebase. Test images left on staging Cloudinary: Arjun's `avatar/` and `cover/`, `gd_admin`'s and a deleted team account's `deeds/`.
- 2026-12-27 [cursor] `pnpm dev` now runs the Auth emulator, API and web together and stops them together; Storage emulator and `storage.rules` removed; README updated.
- 2026-12-27 [chat] User decided: Cursor does the end-to-end browser testing from now on (see Decisions).
- 2026-12-27 [chat] Checked GitHub: `main` (b849839) and `phase-2b` (fe66822) are both pushed. No new work since 2026-12-20. Still waiting on the user: OK for the seed photo run, and the Phase 2b browser pass.
- 2026-12-20 [cursor] Phase 2b built on `phase-2b`: admin API (overview, users, roles, suspensions, AdminAction log, `pnpm admin:grant`), web Admin area (Overview/Users/Reports/Activity, confirm on every action), team accounts (`X-Act-As`, Team badge everywhere, post-as picker), seed photos + plain seed names, initials fix. Checked in Chrome on local data. 59 API tests, web build OK. Seed photo upload not run yet (waiting for OK).
- 2026-12-20 [cursor] Checked the rest of the browser pass in Chrome (dev admin): Discover people/deed search, infinite scroll (20 → 33 with temp deeds, removed after), empty states (Following, Saved, Notifications, profile), Google sign-in on the emulator → onboarding. Avatar/cover upload not clicked through (would hit the real Cloudinary; same path as deed photos). Ticked section 4, stopped tracking `tsconfig.tsbuildinfo`, merged `phase-2` into `main` (not pushed). Initials bug left for Phase 2b C.
- 2026-12-20 [chat] User's browser pass (2 accounts, @teja23 and @sira): sign-up, following each other, a deed with a real Cloudinary photo, like, comment, vouch, notifications with unread badge and mark-all-read all worked. Still seen: initials show "M("/"D("/"A(" (planned fix in Phase 2b C). Email-verify banner on the emulator is expected (no real email is sent). Not yet tried: Google sign-in, profile photo change, Discover search, infinite scroll, empty states.
- 2026-12-20 [cursor] Open items 1–2 done on `phase-2`: Cloudinary `asset_folder` + `public_id_prefix` (real staging upload passed the ownership check), `/v1/admin/reports` → `AdminReportDto` with tests. 42 API tests pass. Waiting on the user's browser pass.
- 2026-12-20 [chat] Created this file. Recap: Phase 2 built on `phase-2` (last commit f95474d), open items above; Phase 2b not started.
- 2026-11-30 [chat] Agreed Phase 2b scope (admin + team accounts). Staging Firebase + Cloudinary set up.
- 2026-11-30 [cursor] Phase 2 sections 1–3, 5 done; 38 API tests; work moved to branch `phase-2`.
