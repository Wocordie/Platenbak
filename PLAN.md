# PLAN.md — Vinyl Collection App (MVP)

## MVP scope
1. Add a record: take/upload photos (front, back), enter artist, record name, year, genres, tracklist.
2. View the collection like a real record collection (shelf of spines + crate-flip browsing of covers).
3. Search by artist, record name, and genre.
4. Works in browser, Android and iPhone (installable PWA).
5. Stored locally (offline-first) and synced to a small backend.

## Explicitly NOT in MVP
OCR / online metadata lookup, wishlist, multi-user accounts, native app store builds, barcode scanning.

## Task rules (for the agent)
- One task per session. Start a fresh session for each task.
- Each task lists files to touch and a "Done when" checklist. Satisfy exactly that.
- Run `pnpm check` at the end. Commit. Stop.

## Suggested prompt for every session
> Read AGENTS.md and PLAN.md. Do task **X.Y only**. Read only the files the task lists. When finished, run `pnpm check`, tick the box in PLAN.md, commit, and stop.

---

## Phase 0 — Project setup

- [x] **0.1 Monorepo scaffold**
  - Create pnpm workspace with `packages/shared`, `apps/web` (Vite React TS), `apps/server` (Hono, TS, tsx for dev).
  - Root scripts: `dev`, `check`, `lint`, `typecheck`, `test`. Add ESLint, Prettier, Vitest, `.gitignore`, `tsconfig.base.json`.
  - Done when: `pnpm install` works; `pnpm check` passes with one trivial test per package; `pnpm dev` starts web on :5173 and server on :8787 returning `{ok:true}` at `GET /api/health`.
  > Scaffolded pnpm workspace (shared/web/server) with root scripts, ESLint flat config + Prettier, tsconfig.base.json; `shared` is consumed as TS source via workspace link.
  > Verified: `pnpm check` green (1 test per package); `pnpm dev` serves web on :5173 and `GET /api/health` returns `{"ok":true}` on :8787.

- [x] **0.2 Global styles and app shell**
  - Files: `apps/web/src/styles/tokens.css`, `global.css`, `App.tsx`, router with routes `/`, `/record/:id`, `/new`, `/edit/:id`, `/settings`.
  - Bottom tab bar (Collection, Add, Settings). Dark, warm "record shop" look (wood/cream/black palette via CSS variables).
  - Done when: navigating between 3 placeholder pages works at 375px and 1280px width; one component test renders the shell.
  > Added react-router-dom v6 with all five routes, bottom tab bar (Collection/Add/Settings), and wood/cream/black tokens in global.css; mobile-first with 56px tab targets, content max-width centered at all widths.
  > Verified: shell component test passes (tab bar + active state); dev server serves all modules on :5173.

## Phase 1 — Shared types

- [x] **1.1 Schemas and types**
  - Files: `packages/shared/src/schemas.ts`, `types.ts`, `index.ts`.
  - zod schemas: `TrackSchema`, `RecordSchema`, `PhotoMetaSchema`, plus `SyncPushSchema` and `SyncPullResponseSchema` (see Phase 7 for shape). Infer TS types from zod.
  - Done when: tests validate a good record, reject missing artist/title, reject bad dates.
  > Added zod 3 schemas (Track/Record/PhotoMeta/SyncPush/SyncPullResponse) matching the AGENTS.md data model; `index.ts` now re-exports schemas + inferred types (dropped the 0.1 APP_NAME placeholder).
  > Verified: `pnpm check` green — 5 shared tests cover good record, missing artist/title, bad dates, and sync shapes.

- [x] **1.2 Normalization helper**
  - File: `packages/shared/src/normalize.ts` with `normalize(s)`, `matchesQuery(record, query)`.
  - `normalize("Björk ")` → `"bjork"`. `matchesQuery` requires every whitespace-separated query token to be a substring of artist, title, or any genre.
  - Done when: tests cover diacritics, case, multiple tokens, empty query (matches all), genre match.
  > `normalize` = lowercase + NFD diacritic strip + trim + space collapse; `matchesQuery` requires every token to hit artist, title or a genre (empty query matches all). Re-exported from `index.ts`.
  > Verified: `pnpm check` green — 5 new tests cover diacritics, case, multi-token, empty query and genre match.

## Phase 2 — Local data layer (web)

- [x] **2.1 Dexie schema**
  - File: `apps/web/src/db/dexie.ts`. Tables: `records` (id, artistNorm, titleNorm, updatedAt, dirty), `photos` (id, recordId, updatedAt, uploaded), `meta` (key). Store normalized fields on the record for fast search. Version 1.
  - Done when: test using `fake-indexeddb` can open DB and insert a record and a photo with a Blob.
  > Dexie `platenbak` v1 with typed tables (records/photos/meta); row types add web-only extras (`artistNorm`/`titleNorm`/`dirty`, `blob`/`uploaded`) on top of the shared types.
  > Verified: fake-indexeddb test (node env) opens the DB and round-trips a record plus a photo with a Blob; `pnpm check` green.

- [x] **2.2 Records repository**
  - File: `apps/web/src/db/records.ts`: `createRecord`, `updateRecord`, `softDeleteRecord`, `getRecord`, `listRecords` (excludes deleted, sorted by artistNorm then year then titleNorm). Every write sets `updatedAt = now` and `dirty = true`.
  - Done when: tests cover create/update/delete/list ordering and dirty flag.
  > `records.ts` repository over the Dexie table: create (uuid + timestamps + normalized fields), partial update, soft delete, get, and list sorted by artistNorm → year (missing last) → titleNorm; every write stamps `updatedAt` and `dirty`.
  > Verified: 9 fake-indexeddb tests cover create/update/delete/get/list ordering, exclusion of deleted rows and the dirty flag; `pnpm check` green.

- [x] **2.3 Photos repository + image processing**
  - Files: `apps/web/src/db/photos.ts`, `apps/web/src/lib/image.ts`.
  - `processImage(file)` → `{ full: Blob, thumb: Blob, width, height }` using canvas, EXIF-orientation aware (use `createImageBitmap(file, { imageOrientation: 'from-image' })`). Max 1600px long edge, thumbnail 400px.
  - Repository: `addPhoto(recordId, kind, file)`, `getPhotoBlob`, `getThumbBlob`, `listPhotosForRecord`, `softDeletePhoto`, `setCover`.
  - Done when: pure-logic parts (size calculation) unit tested; repository tested with mocked `processImage`.
  > `lib/image.ts`: pure size math (`scaleToMaxEdge`, never upscales, min 1px) + `processImage` via `createImageBitmap(file, { imageOrientation: 'from-image' })` → canvas JPEG 0.85 (full ≤1600px, thumb ≤400px).
  > `db/photos.ts`: addPhoto/getPhotoBlob/getThumbBlob/listPhotosForRecord (non-deleted)/softDeletePhoto/setCover (via `updateRecord`). Note: extended `LocalPhoto` with a required `thumbBlob` field (no index change, Dexie stays v1; 2.1 test + AGENTS.md updated) since both blobs must be stored for task 8.3's full+thumb upload.

## Phase 3 — Add / edit record UI

- [ ] **3.1 PhotoPicker component**
  - File: `components/PhotoPicker.tsx`. Two buttons: "Take photo" (`<input type=file accept=image/* capture=environment>`) and "Choose from library". Shows thumbnails with remove button and kind selector (front/back/other). First photo defaults to front/cover.
  - Done when: component test selects a file and fires `onAdd`; works without any camera API.

- [ ] **3.2 Track list editor**
  - File: `components/TrackListEditor.tsx`. Add/remove/reorder (up/down buttons, no drag-drop library) tracks; fields side, number, title. Option "Add side B" that continues numbering.
  - Done when: tests for add, remove, reorder, side B.

- [ ] **3.3 Genre chips input**
  - File: `components/GenreInput.tsx`. Type and press Enter/comma to add chip; suggests genres already used in the collection (prop `suggestions`).
  - Done when: tests for add, remove, dedupe case-insensitively.

- [ ] **3.4 Add/Edit record page**
  - Files: `pages/EditRecordPage.tsx` (used for `/new` and `/edit/:id`), form validation with shared zod schema.
  - Fields: photos, artist*, title*, year, genres, tracks, notes. Save writes via repositories, then navigates to `/record/:id`. Unsaved-changes warning on cancel.
  - Done when: integration test creates a record with 2 tracks and 1 photo and finds it in the DB; edit flow updates it.

- [ ] **3.5 Record detail page**
  - File: `pages/RecordPage.tsx`. Large cover, flip to back photo, tracklist grouped by side, genres, notes, Edit and Delete (with confirm).
  - Done when: renders from DB; delete soft-deletes and returns to collection.

## Phase 4 — Collection views (the "real collection" feel)

- [ ] **4.1 Shelf view (spines)**
  - Files: `components/Spine.tsx`, `components/Shelf.tsx`, `pages/CollectionPage.tsx`.
  - Records stand upright side by side on a wooden shelf, rows wrap. Each spine is a narrow vertical card showing artist + title rotated 90° on a color derived deterministically from the record id (HSL from hash). Tapping a spine pulls it out slightly (translateY + shadow) and opens the detail page. Alphabetical by artist.
  - Done when: 200 seeded records render smoothly (virtualize rows or use `content-visibility: auto`); snapshot/behavior test for sorting.

- [ ] **4.2 Crate view (flip through covers)**
  - Files: `components/Crate.tsx`. Vertical stack of covers seen from above the crate, like crate-digging: swipe/scroll or tap next/previous to flip a cover forward; the current cover is large, the others peek at the top edge (CSS 3D transforms, perspective). Uses thumbnails; falls back to colored placeholder if no photo.
  - Done when: next/prev works with buttons and keyboard arrows and touch swipe; only ±5 covers mounted.

- [ ] **4.3 View toggle + dev seed**
  - Toggle Shelf/Crate in the collection header, stored in `localStorage`. Add a "Load demo data (50 records)" button in Settings, dev builds only.
  - Done when: toggle persists across reload; seed function covered by a test.

## Phase 5 — Search

- [ ] **5.1 Search logic**
  - File: `apps/web/src/db/search.ts`: `searchRecords(query, { field?: 'all'|'artist'|'title'|'genre' })` using `matchesQuery` from shared over `listRecords()` (the collection is small; no search index needed). Debounce handled in UI.
  - Done when: tests for each field filter, multi-token, no results, diacritics.

- [ ] **5.2 Search UI**
  - Files: `components/SearchBar.tsx`, integrate in `CollectionPage`. Field chips (All, Artist, Record, Genre) + a genre filter row from existing genres. Result count and "No records found" empty state. Works in both Shelf and Crate views.
  - Done when: typing filters within 150 ms debounce; component tests for chip selection and empty state.

## Phase 6 — PWA (mobile install + offline)

- [ ] **6.1 Manifest and service worker**
  - Configure `vite-plugin-pwa` (autoUpdate, precache app shell, `navigateFallback`, exclude `/api/*`). Icons 192/512 + maskable (generate a simple SVG-based vinyl icon). `theme_color` and `display: standalone`.
  - Done when: `pnpm --filter web build && preview` passes Lighthouse PWA installability checks (manual note in PLAN) and app loads offline after first visit.

- [ ] **6.2 Storage persistence and install hint**
  - In `SettingsPage`: call `navigator.storage.persist()` on first save, display persisted status and approximate storage usage (`navigator.storage.estimate()`). Show iOS hint "Share → Add to Home Screen" when on iOS Safari and not standalone.
  - Done when: logic isolated in `lib/storage.ts` with unit tests (mock `navigator`).

- [ ] **6.3 Export / import backup (safety net)**
  - Settings: "Export JSON" (records + photos as base64 or zip-less JSON) and "Import". Gives a recovery path independent of sync.
  - Done when: round-trip test export → clear DB → import yields identical records.

## Phase 7 — Backend

- [ ] **7.1 Server DB and auth**
  - Files: `apps/server/src/db.ts`, `auth.ts`, `index.ts`. SQLite via better-sqlite3, file at `DATA_DIR/vinyl.db`. Tables: `records` (id PK, json TEXT, updated_at, deleted_at, seq INTEGER UNIQUE), `photos` (id PK, record_id, meta_json, updated_at, deleted_at, seq, file_path). `seq` comes from a single `meta` counter incremented per write (this is the sync cursor).
  - Auth: `Authorization: Bearer <API_TOKEN>` from env; 401 otherwise. CORS allows the web origin from env.
  - Done when: tests with in-memory DB and Hono `app.request()` for health, 401, 200.

- [ ] **7.2 Sync endpoints**
  - `POST /api/sync/push` body `{ records: Record[], photos: PhotoMeta[] }` — upsert each item only if incoming `updatedAt` is newer than stored; return `{ accepted: ids[], cursor }`.
  - `GET /api/sync/pull?since=<seq>` → `{ records, photos, cursor }` with items whose `seq > since` (include soft-deleted).
  - Validate all input with the shared zod schemas.
  - Done when: tests for create, update newer wins, stale update ignored, delete propagates, pull with cursor returns only newer items.

- [ ] **7.3 Photo file endpoints**
  - `PUT /api/photos/:id/full` and `/thumb` (raw body, content-type image/jpeg, size limit 10 MB), stored under `DATA_DIR/photos/`. `GET` same paths returns the file (with ETag). `HEAD` to check existence.
  - Done when: upload/download round-trip test; oversize rejected with 413; path traversal impossible (IDs validated as UUID).

## Phase 8 — Sync client

- [ ] **8.1 Sync settings**
  - Settings fields: server URL, API token (stored in `meta` table). "Test connection" button hitting `/api/health` with token. Sync toggle.
  - Done when: values persist; connection test shows success/error.

- [ ] **8.2 Metadata sync**
  - File: `apps/web/src/db/sync.ts`: `syncOnce()` = push all `dirty` records/photo metas → on success clear `dirty` → pull since stored cursor → apply items where remote `updatedAt` is newer than local (never overwrite a newer local) → store cursor. Pure merge function `mergeRemote(local, remote)` separately exported and tested.
  - Done when: tests with a mocked fetch for push, pull, conflict (local newer wins, remote newer wins), soft-delete propagation.

- [ ] **8.3 Photo sync**
  - Upload blobs for photos with `uploaded=false` (full + thumb), mark uploaded. For pulled photo metas with no local blob, download thumb first, full lazily on detail view. Retry with backoff; failures never block metadata sync.
  - Done when: tests with mocked fetch cover upload, download, and failure retry.

- [ ] **8.4 Triggers and status UI**
  - Run sync on app start, on `online` event, after a save (debounced 3 s), and via manual "Sync now". Header indicator: synced / syncing / offline / error with last-sync time.
  - Done when: indicator component tested for each state; no sync attempts when disabled or offline.

## Phase 9 — Packaging and real-device check

- [ ] **9.1 Docker deployment**
  - `Dockerfile` for the server (and optionally serving the built web app as static files from the same Hono server), `docker-compose.yml` with a volume for `DATA_DIR`, `.env.example` (`API_TOKEN`, `DATA_DIR`, `ALLOWED_ORIGIN`).
  - Done when: `docker compose up` serves the app and API on one port.

- [ ] **9.2 README and manual test script**
  - README: setup, env vars, how to expose over HTTPS (Caddy, Tailscale, or Cloudflare Tunnel — HTTPS is required for installable PWA and camera on phones). Manual checklist: add record with camera on iPhone and Android, install to home screen, go offline and add a record, reconnect and verify sync on a second device, search each field.
  - Done when: checklist exists in `docs/MANUAL_TEST.md`.

---

## Post-MVP backlog (do not start)
- OCR of cover text + Discogs/MusicBrainz lookup to auto-fill fields
- Wishlist
- Barcode scanning
- Per-record condition, purchase price, play count
- Capacitor wrap for App Store / Play Store
- Multi-user auth
