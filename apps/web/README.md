# @repo/web

The Good Deeds web app (Next.js 16, React 19, Tailwind v4).

It talks only to `apps/api` (`NEXT_PUBLIC_API_URL`), signs people in with Firebase Auth (the local
emulator in development) and uploads photos straight to Cloudinary with a signature from the API.

- `src/services/contracts.ts` — the data-access interfaces; `src/services/api/` implements them.
- `src/store/` — Zustand stores: deeds and people cached by id, cursor-paginated lists, session.
- `src/hooks/` — business logic used by components.

```bash
pnpm --filter @repo/web dev     # http://localhost:3100
```

See the root README for env variables and running the API and emulator.
