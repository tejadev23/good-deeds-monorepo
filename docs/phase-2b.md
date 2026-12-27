# Phase 2b — Admin area and team accounts

Goal: the founding team can run the platform from the web app (see what's happening, manage people and
roles, handle reports, see who did what) and post as honest **Team** accounts instead of invented people.
Seed data gets photos so local/staging looks real, while staying clearly dev-only.

Read `CLAUDE.md` and `docs/context.md` first. Branch: `phase-2b`.

## Decisions already made (from the planning chat)

- Roles are **USER** and **ADMIN** only.
- The first admin is created only with `pnpm admin:grant <email>`, never from the website. `ADMIN_EMAILS` stays as a fallback: those emails become ADMIN the first time they sign in.
- You can't remove the last admin, and you can't demote yourself.
- Every admin action is written to an `AdminAction` log.
- **Team accounts** are house accounts with a visible "Team" badge. No invented personas in production; seed and sample accounts exist only locally or on staging.
- A live metrics dashboard comes later. `GET /v1/admin/overview` is built as a reusable service so the dashboard can call it.

## Decisions made while writing this (overrule in `docs/context.md` if wrong)

- **Acting-as.**
  - Admins send `X-Act-As: <team account id>`. The API then treats the request as coming from that team account.
  - Using the header without being an admin is `403`, and so is pointing it at a non-team account.
  - Every write request (POST/PUT/PATCH/DELETE) made while acting as a team account is logged as `ACT_AS`, with the method and path. Reads aren't logged, because unread-count polling would flood the log.
  - `/v1/admin/*` refuses the header: you can't moderate while acting as a team account.
- **Team accounts never sign in.**
  - They get a placeholder `firebaseUid` (`team-<uuid>`) that no Firebase token can match, and a placeholder email `team-<uuid>@team.invalid`.
  - Neither value is ever returned. Admins edit a team account's profile and photos by acting as it.
- **No emails in admin responses.** CLAUDE.md forbids exposing other people's emails. Admin user search matches username or name, or an *exact* email, but never returns the email.
- **Suspending.** You can't suspend yourself or another admin (remove their admin role first). Team accounts can't be made admins.
- **Log actor.** `AdminAction.actorId` is null when the action came from the CLI.
- **Metrics definitions.**
  - Day buckets are in UTC.
  - Signups are counted by `users.created_at`.
  - Deeds are counted by `deeds.created_at`, including ones deleted since.
  - Weekly active users: distinct non-team people who posted, commented, liked, saved or followed in the last 7 days.
- **Seed photos.** Free-licence Unsplash photos (https://unsplash.com/license) from the prototype's catalogue. Avatars are scenery, never a real person's face on a made-up person. `--no-photos` skips uploading. Cloudinary fetches them from their URL, so nothing is downloaded locally. The upload is skipped when Cloudinary isn't configured.

## Work list

### A. Roles & admin

**API** (`apps/api/src/modules/admin`, every response a `*Dto` from `@repo/shared`, with tests in `apps/api/test/admin*.test.ts`)
- [x] `AdminAction` model: `id`, `actorId?`, `action` (enum), `targetType?`, `targetId?`, `details` (JSON), `createdAt`. Migration.
- [x] `logAdminAction()` helper. It's called by every admin endpoint, by report resolution, by admins deleting other people's deeds or comments, and by acting-as writes.
- [x] `GET /v1/admin/overview` → `AdminOverviewDto`:
  - totals: members, team accounts, deeds, open reports
  - weekly active users
  - signups by day and deeds by day for the last 30 days, with empty days filled in as zero
- [x] `GET /v1/admin/users?q=&role=&status=&team=&cursor=&limit=` → `Page<AdminUserDto>`: summary, role, status, isTeam, onboarded, deed count, joinedAt.
- [x] `PUT` / `DELETE /v1/admin/users/:id/admin`: grant or remove admin.
  - Refuse self-demotion and removing the last admin.
  - Serialise role changes with an advisory lock so two admins can't demote each other at the same moment.
- [x] `PUT` / `DELETE /v1/admin/users/:id/suspend`.
- [x] Reports endpoints (existing): resolving a report now writes to the log.
- [x] `GET /v1/admin/actions?cursor=&limit=&actorId=&targetId=` → `Page<AdminActionDto>`, newest first.
- [x] `pnpm admin:grant <email>` (`packages/database/scripts/admin-grant.ts`).
  - The person must have signed in once.
  - Logs `GRANT_ADMIN` with a null actor.
  - Works against any database, because it's how production gets its first admin.

**Web**
- [x] An "Admin" nav item, shown only when `me.role === "ADMIN"`.
- [x] An `admin` route-guard area: non-admins are sent to the feed.
- [x] `/admin` **Overview**: stat tiles plus signups and deeds per day charts.
- [x] `/admin/users`: search and filters, grant or remove admin, suspend or unsuspend.
- [x] `/admin/reports`: preview of each item, with dismiss, hide deed, remove comment and suspend user.
- [x] `/admin/activity`: the action log.
- [x] Every action asks for confirmation (`ConfirmDialog`) and shows a loading state.

### B. Team accounts
- [x] `isTeam Boolean @default(false)` on `User` (migration). `isTeam` is added to `UserSummaryDto` (an additive change) and to profile and `MeDto`.
- [x] A "Team" `<Badge>` next to the name everywhere a name appears: deed card, deed page, comments, profile, people lists, notifications, suggestions and search.
- [x] `POST /v1/admin/team-accounts` `{ username, name, bio?, location?, interests? }` → `AdminUserDto`. Creates an onboarded team account and logs `CREATE_TEAM_ACCOUNT`.
- [x] `X-Act-As` support in the `authenticate` middleware, plus `ACT_AS` logging, with tests:
  - a non-admin using it gets 403
  - a non-team target gets 403
  - an admin route gets 403
  - a deed is created as the team account
  - the write is logged
- [x] Web:
  - "Create team account" on the Users page.
  - A "Post as" picker in the create-deed form (admins only: yourself or a team account). The web services pass `X-Act-As` for that request only.
- [x] No team accounts are created by migrations or by production code. Admins create them by hand.

### C. Seed and polish (dev/staging only)
- [x] `pnpm db:seed` (run against staging Cloudinary on 2026-12-27; a second run reused the same photos):
  - Uploads sample photos into each seed person's Cloudinary folder (`gd/users/<uid>/deeds|avatar`) when Cloudinary is configured, so deeds and avatars have images.
  - Still refuses production and non-local databases.
- [x] Seed display names lose "(seed)" ("Meera", "Arjun"…). Usernames keep the `seed_` prefix and emails stay on `seed.gooddeeds.test`.
- [x] `initials()` uses letters only: "Admin (dev)" → "AD", not "A(". A name with no letters falls back to "?".

## Done when

All checked in Chrome on local data on 2026-12-27 (details in the `docs/context.md` log).

- `pnpm typecheck`, `pnpm test` and `pnpm --filter @repo/web build` pass.
- Manually, with the emulators:
  1. `pnpm admin:grant` makes an account admin and the Admin nav appears.
  2. Grant admin to a second account, then try to demote yourself and remove the last admin; both are refused.
  3. Suspend and unsuspend someone.
  4. Resolve a report.
  5. Create a team account, post a deed as it and see the Team badge.
  6. Every one of those steps shows up in Activity.
- `docs/api.md` documents every new endpoint and the `X-Act-As` header.
