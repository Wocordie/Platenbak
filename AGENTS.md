# AGENTS.md — Vinyl Collection App

Offline-first PWA to catalog a vinyl record collection. Works in desktop/mobile browsers and installs on Android/iPhone home screens. Data is stored locally and synced to a small backend.

## How you must work (read this first)
- Work on ONE task from `PLAN.md` per session. Do not start the next task.
- Before coding: read the task, then read only the files it lists. Do not scan the whole repo.
- Make the smallest change that satisfies the task's "Done when" list.
- After coding: run `pnpm check` (typecheck + lint + tests). Fix failures. Never mark a task done while it fails.
- When done: tick the task box in `PLAN.md`, write a 2-line note under it, `git add -A && git commit -m "<task id>: <summary>"`, then STOP.
- If something is unclear or the task seems wrong, stop and ask. Do not invent requirements.
- Never add a dependency that is not listed in the Stack section without asking.
- Keep files under ~200 lines. Split if larger. One component per file.
- No `any`. No `// @ts-ignore`. No commented-out code. No placeholder/TODO implementations presented as done.

## Stack (fixed)
- Monorepo: pnpm workspaces
  - `packages/shared` — TypeScript types + zod schemas shared by web and server
  - `apps/web` — React 18 + Vite + TypeScript + React Router
  - `apps/server` — Node 22 + Hono + better-sqlite3 + zod
- Local DB (browser): Dexie (IndexedDB). Photos stored as Blobs.
- Styling: plain CSS modules (no Tailwind, no UI library).
- PWA: `vite-plugin-pwa`.
- Tests: Vitest everywhere. `fake-indexeddb` for Dexie tests. Testing Library for components.
- Lint/format: ESLint + Prettier.

## Repo layout
```
packages/shared/src/        types.ts, schemas.ts, normalize.ts, index.ts
apps/web/src/
  db/                       dexie.ts, records.ts, photos.ts, search.ts, sync.ts
  components/               small reusable UI
  pages/                    CollectionPage, RecordPage, EditRecordPage, SettingsPage
  styles/                   global.css, tokens.css
apps/server/src/            index.ts, db.ts, routes/, auth.ts
```

## Data model (source of truth is `packages/shared`)
- `Record`: id (uuid v4), artist, title, year?, genres: string[], notes?, tracks: Track[], coverPhotoId?, createdAt, updatedAt (ISO strings), deletedAt: string | null
- `Track`: id, side (string, e.g. "A"), number (int), title
- `Photo` (metadata): id, recordId, kind ("front" | "back" | "other"), mime, width, height, createdAt, updatedAt, deletedAt: string | null
- Web-only local extras: photo `blob`, `thumbBlob`, `uploaded: boolean`; record `dirty: boolean`.
- Deletes are soft (`deletedAt`). Never hard-delete synced rows.
- Conflict rule: last-write-wins by `updatedAt`.

## Conventions
- All IDs generated client-side with `crypto.randomUUID()`.
- All DB access in the web app goes through `apps/web/src/db/*`. Components never call Dexie directly.
- Search normalization lives in `packages/shared/src/normalize.ts` (lowercase, strip diacritics, trim, collapse spaces) and is used by both the search code and tests.
- Images are downscaled client-side before storing (max 1600px long edge, JPEG quality 0.85) and a 400px thumbnail is generated.
- Mobile-first layout. Min tap target 44px. Test at 375px width.
- Accessibility: every button has a text or aria-label; images have alt text.

## Commands
- `pnpm install`
- `pnpm dev` — runs web + server
- `pnpm check` — typecheck, lint, test (must pass before commit)
- `pnpm --filter web test`, `pnpm --filter server test`, `pnpm --filter shared test`

## Gotchas to remember
- Camera via `getUserMedia` needs HTTPS (localhost is exempt). For capture use `<input type="file" accept="image/*" capture="environment">` as the primary method; it works everywhere including iOS Safari.
- iOS Safari can evict IndexedDB for sites not installed to the home screen. Call `navigator.storage.persist()` and show an "Install app" hint in Settings.
- Service worker caching must never cache `/api/*` responses.
