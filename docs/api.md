# API v1

Base URL: `http://localhost:4100/v1` locally. Send `Authorization: Bearer <Firebase ID token>` when signed in.
Errors always look like `{ "error": { "code": "not_found", "message": "Deed not found" } }`.
A suspended account gets `403` with code `account_suspended` on every signed-in request; clients should leave the app and say so.
Lists return `{ "items": [...], "nextCursor": "…" | null }`; pass `?cursor=<nextCursor>&limit=20` for the next page.

Guards: 🌐 anyone · 🔑 signed in · 👤 signed in + onboarded · 🛡 admin

## Me
| Method | Path | | Notes |
| --- | --- | --- | --- |
| GET | `/me` | 🔑 | Creates the account on first call |
| GET | `/me/username-available?username=` | 🔑 | |
| POST | `/me/onboarding` | 🔑 | `{ username, name, location?, interests? }` — once |
| PATCH | `/me` | 👤 | `{ name?, bio?, location?, interests?, avatarUrl?, coverUrl? }` — a new `avatarUrl`/`coverUrl` must be the `secure_url` of your own upload (kind `avatar`/`cover`); `null` clears; an unchanged URL is accepted |
| GET | `/me/saved` | 👤 | Saved deeds |
| PUT | `/me/devices` | 👤 | `{ token, platform }` push token |
| DELETE | `/me/devices/:token` | 🔑 | |

## People
| Method | Path | | Notes |
| --- | --- | --- | --- |
| GET | `/users?q=` | 🌐 | Search onboarded people by username or name, A→Z. Leading `@` ignored |
| GET | `/users/suggested?limit=` | 🌐 | `SuggestedUserDto` (+ `recentDeeds`): most deeds in 30 days, then newest members. Skips self, followed, blocked. Limit 1–20 (default 5), `nextCursor` always null |
| GET | `/users/:username` | 🌐 | Profile + stats + viewer flags |
| GET | `/users/:username/followers` · `/following` | 🌐 | |
| PUT / DELETE | `/users/:username/follow` | 👤 | |
| PUT / DELETE | `/users/:username/vouch` | 👤 | "I know they do real good" |
| PUT / DELETE | `/users/:username/block` | 👤 | Also removes follows both ways |

## Deeds
| Method | Path | | Notes |
| --- | --- | --- | --- |
| GET | `/deeds` | 🌐 | `scope=all\|following`, `category`, `q`, `author`, `sort=recent\|trending` (trending = most likes + comments in the last 7 days; its `nextCursor` is an offset and pages may shift as people react) |
| POST | `/deeds` | 👤 | `{ title, description, category, activityDate, location?, images?, inspiredById?, challenge? }` · max 5/day |
| GET | `/deeds/:id` | 🌐 | |
| DELETE | `/deeds/:id` | 👤 | Author or admin (soft delete) |
| GET | `/deeds/:id/ripples` | 🌐 | Deeds this one inspired |
| PUT / DELETE | `/deeds/:id/like` · `/save` · `/confirm` | 👤 | `confirm` = "I was there" |
| GET | `/deeds/:id/comments` | 🌐 | Oldest first |
| POST | `/deeds/:id/comments` | 👤 | `{ text }` · max 30/hour |
| DELETE | `/comments/:id` | 👤 | Commenter, deed author or admin |

Images are uploaded by the client straight to Cloudinary (see [Uploads](#uploads)); the deed body sends the upload result as `{ storagePath: public_id, url: secure_url, width?, height? }`. The API rejects anything that isn't an untransformed `https://res.cloudinary.com/<our cloud>/image/upload/…` URL for that exact `public_id` inside the author's `gd/users/<user id>/` folder.

## Uploads
| Method | Path | | Notes |
| --- | --- | --- | --- |
| POST | `/uploads/sign` | 👤 | `{ kind: deeds \| avatar \| cover }` → `UploadSignatureDto` |

Photos go straight from the client to Cloudinary. Ask for a signature, then POST the file to `uploadUrl` as
multipart form data with `file` plus every key in `params` (unchanged, they're signed). Check the file against
`allowedFormats` and `maxFileBytes` first — Cloudinary can't enforce the size per signature. A signature is valid
for `expiresIn` seconds. The account uses Cloudinary's dynamic folder mode, so `params` carries `asset_folder` and
`public_id_prefix` (both `gd/users/<user id>/<kind>`), never `folder`, and `transformation`: everything is stored
as a converted JPEG, so the original's metadata (such as GPS) is never published; the returned `public_id` looks like
`gd/users/<user id>/<kind>/<random>`. Answers `503 unavailable` if the server has no Cloudinary credentials.

## Notifications
| Method | Path | | |
| --- | --- | --- | --- |
| GET | `/notifications` | 👤 | |
| GET | `/notifications/unread-count` | 👤 | |
| POST | `/notifications/:id/read` · `/notifications/read-all` | 👤 | |

## Safety
| Method | Path | | Notes |
| --- | --- | --- | --- |
| POST | `/reports` | 👤 | `{ targetType, targetId, reason, details? }` |

## Admin
Everything under `/admin` needs an admin (🛡). Responses never include emails or Firebase uids. Every change is
written to the action log (`GET /admin/actions`), as are admins deleting other people's deeds or comments.

| Method | Path | | Notes |
| --- | --- | --- | --- |
| GET | `/admin/overview` | 🛡 | `AdminOverviewDto`: totals (members, team accounts, deeds, open reports), weekly active users, signups and deeds per UTC day for the last 30 days (zero-filled, oldest first) |
| GET | `/admin/users` | 🛡 | `?q=&role=USER\|ADMIN&status=ACTIVE\|SUSPENDED&team=true\|false&cursor=&limit=` → `Page<AdminUserDto>`. `q` matches username or name, or an exact email |
| PUT · DELETE | `/admin/users/:id/admin` | 🛡 | Grant / remove admin → 204. `403` to remove your own; `409` for the last admin, team accounts or suspended people |
| PUT · DELETE | `/admin/users/:id/suspend` | 🛡 | Suspend / restore → 204. `403` for yourself; `409` for admins (remove the role first) |
| GET | `/admin/reports` | 🛡 | Open reports, newest first → `Page<AdminReportDto>` (with a `target` preview: label, author, removed; `null` if the item is gone) |
| POST | `/admin/reports/:id/resolve` | 🛡 | `{ action: dismiss \| hide_deed \| remove_comment \| suspend_user }` → 204. Closes every open report on the same item |
| GET | `/admin/actions` | 🛡 | `?actorId=&targetId=&cursor=&limit=` → `Page<AdminActionDto>`, newest first. `actor: null` means the CLI |
| POST | `/admin/team-accounts` | 🛡 | `{ username, name, bio?, location?, interests? }` → `201 AdminUserDto`. An onboarded team (house) account that can never sign in |

The first admin is made from a terminal with `pnpm admin:grant <email>` (the person must have signed in once).
`ADMIN_EMAILS` still makes those emails admins on their first sign-in.

### Team accounts and `X-Act-As`
Team accounts are official house accounts (`isTeam: true` on every user summary, profile and `MeDto`; clients show a
"Team" badge next to the name). An admin acts as one by adding `X-Act-As: <team account id>` to any request: it then
runs as the team account, uploads go to that account's folder, and `GET /me` returns it (with `email: ""`).
`403` when the caller isn't an admin, the id isn't an active team account, or the route is under `/admin`; `400` for a
malformed id. Every write (POST/PUT/PATCH/DELETE) made this way is logged as `ACT_AS` with method, path and status.
