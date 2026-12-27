# Deploying (Vercel + Neon, free plans)

The first online version is a **staging** version: staging Firebase (`gd-staging-2026`) and the shared staging
Cloudinary. Before a public launch, move to the project's own Cloudinary and Firebase (see `docs/context.md`).

| Part | Where | Root Directory |
| --- | --- | --- |
| Web (`apps/web`) | Vercel project, Next.js | `apps/web` |
| API (`apps/api`) | Vercel project, one function in Singapore (`sin1`) | `apps/api` |
| Database | Neon Postgres Free, Singapore (`ap-southeast-1`) | |

Live: https://gdeeds.vercel.app (also `good-deeds-staging.vercel.app`), API https://good-deeds-staging-api.vercel.app.

Both projects deploy from `main`. Build settings come from each app's `vercel.json`; leave the dashboard's defaults.
The API build (`pnpm vercel-build`) applies database migrations on production deploys only.

## Environment variables

**API project** (Production only, so preview deployments can't touch the live database)

| Name | Value |
| --- | --- |
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | Set by the Neon integration (pooled for the app, direct for migrations) |
| `CORS_ORIGINS` | The web addresses, comma-separated, no trailing slash |
| `FIREBASE_PROJECT_ID` | `gd-staging-2026` |
| `FIREBASE_SERVICE_ACCOUNT_BASE64` | Secret. Service account JSON, base64 on one line: `base64 -i key.json \| pbcopy` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Secret. Same values as `apps/api/.env` |

Everything except the database URLs in one paste: `scripts/vercel-api-env.sh <key.json> <web url> | pbcopy`.

Never set `FIREBASE_AUTH_EMULATOR_HOST` (the API refuses to start). Leave `ADMIN_EMAILS` empty: the API doesn't
check that an email is verified, so someone else could sign up with that address first and become admin.

**Web project**: `NEXT_PUBLIC_API_URL` (`https://<api project>.vercel.app/v1`), `NEXT_PUBLIC_FIREBASE_PROJECT_ID`,
`NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_APP_ID`. None are secret.
They are baked in at build time, so redeploy after changing them.

## Order

1. Create the API project, add Neon (Singapore), set its variables, deploy. Check `https://<api>/health` → `{"ok":true}`.
2. Create the web project with its variables, deploy.
3. Set `CORS_ORIGINS` on the API to the web URL and redeploy the API.
4. Firebase console → Authentication → Settings → Authorized domains: add the web domain.
5. Sign in on the site once, then make yourself admin: copy the `DATABASE_URL_UNPOOLED`
   value from the Neon page in Vercel, then `DATABASE_URL="$(pbpaste)" pnpm admin:grant <email>`.

Never run `pnpm db:seed` against it; the seed refuses non-local databases anyway.

## Troubleshooting

- "We couldn't load your account" with a 403 from Vercel (an HTML page, not our JSON error): Vercel's automatic attack
  protection is challenging that internet address. See the API project's Firewall page. It clears by itself; don't load-test
  the live site.

## Free plan limits

- Neon: 1 GB storage and 100 compute hours a month. It sleeps after 5 idle minutes, so the first request after that is slower.
- Vercel Hobby: 1M function calls and 100 GB transfer a month. When a limit is hit the feature stops; nothing is billed.
- The API's rate limit (300 requests a minute) is counted per running copy of the function, so it is looser than on one server.
