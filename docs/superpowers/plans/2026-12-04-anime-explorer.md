# Anime & Manga Explorer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A React app that searches anime and manga on AniList, shows the detail of each title and keeps a personal catalog (status + score) in localStorage, deployed on Netlify.

**Architecture:** The URL is the source of truth for search, filters and page. A thin AniList client (`fetch` + module-level `Map` cache + typed errors) sits under two hooks (`useMediaSearch`, `useMediaDetail`). The catalog is a set of pure functions over a plain object, wrapped by a `useLibrary` hook that persists it to localStorage. Pages are routed with React Router's data router so `<ScrollRestoration />` can restore the scroll on Back.

**Tech Stack:** Vite, React, JavaScript (no TypeScript), Tailwind CSS v4 via `@tailwindcss/vite`, React Router (`createBrowserRouter`), Vitest (node environment, pure functions only), Netlify.

**Spec:** `docs/superpowers/specs/2026-12-04-anime-explorer-design.md`

## Global Constraints

- API endpoint: `https://graphql.anilist.co` (POST, JSON body `{ query, variables }`), no key.
- Every media query (search, trending, detail, relations shown) excludes adult content: `isAdult: false` and `genre_not_in: ["Ecchi"]`; "Ecchi" and "Hentai" never appear in the genre filter.
- Search waits ~400 ms (debounce) and only searches from 2 characters; each new search aborts the previous one with `AbortController`.
- No automatic retry on errors. 429 message: "Hiciste muchas búsquedas seguidas, probá de nuevo en X segundos" (with `Retry-After` when readable; without it, say "en un minuto").
- Synopsis is rendered as text after stripping tags. `dangerouslySetInnerHTML` is forbidden.
- Title shown: `title.english`, else `title.romaji`.
- localStorage key `anime-explorer:library:v1`; entry `{ id, type, title, coverUrl, format, status, score, updatedAt }`; statuses `PLANNING | CURRENT | COMPLETED | DROPPED`; score `null` or integer 1–10; "Me gustaron" = score ≥ 8 (never stored).
- `CURRENT` label: "Viendo" for anime, "Leyendo" for manga.
- Code, identifiers and comments in English; UI copy and README in Spanish (rioplatense).
- No new runtime dependencies beyond `react`, `react-dom`, `react-router`. Dev dependencies: Vite, `@vitejs/plugin-react`, `tailwindcss`, `@tailwindcss/vite`, `vitest`.
- Accessibility: keyboard-only navigation, visible focus, labels on every control, `alt` = title on covers, one `aria-live="polite"` region announcing result counts and errors, `prefers-reduced-motion` respected, contrast ≥ 4.5:1.
- Visual identity is not decided yet (Luciano's Figma, Monday). Put all colors and fonts as Tailwind `@theme` tokens in `src/index.css` so the palette swap touches one file. Use a neutral dark palette meanwhile and verify its contrast.
- Commits: Conventional Commits, small, body explains the *why* when not obvious, ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. No personal data of Luciano anywhere.

## Review Focus

1. **Hand-edited or stale URLs** (`?page=abc`, `?type=movie`, `?year=1800`, `/anime/xyz`) → fall back to defaults or the 404 page, never a crash or a broken query. Pinned by `parseSearchParams` tests (Task 3) and the id check in Task 6.
2. **Corrupt, foreign or unavailable localStorage** (invalid JSON, an array, entries with bad shape, `setItem` throwing in private mode or when full) → the app starts with an empty or partial library and keeps working in memory. Pinned by `parseLibrary` tests (Task 4) and the `try/catch` in `useLibrary`.
3. **Fast typing with responses arriving out of order** → only the latest search is shown; aborted requests never surface as errors. Pinned by the abort test (Task 2) and the `AbortError` guard in `useMediaSearch` (Task 5).
4. **A detail URL for a missing, adult or Ecchi title** → "Este título no está disponible", with a link back. Pinned by the `not-found` error test (Task 2) and `isAllowedMedia` tests (Task 3).
5. **Titles with missing fields** (no English title, null description, no cover, no staff or studio, no start date) → fallbacks render instead of `undefined`/`null`. Pinned by the helper tests in Task 3.

---

## File Structure

```
anime-explorer/
  index.html
  vite.config.js                 # react + tailwind plugins, vitest config
  package.json
  public/_redirects              # /* /index.html 200
  CLAUDE.md                      # project instructions (Spanish, like Taller)
  README.md
  src/
    main.jsx                     # createBrowserRouter + routes
    index.css                    # @import "tailwindcss"; @theme tokens
    layouts/RootLayout.jsx       # header nav, <Outlet/>, footer w/ AniList credit, <ScrollRestoration/>, live region
    api/anilist.js               # anilistRequest, cachedRequest, AniListError, clearCache
    api/queries.js               # SEARCH_QUERY, DETAIL_QUERY, GENRES_QUERY
    api/search.js                # parseSearchParams, buildSearchVariables, fetchSearchPages
    lib/media.js                 # displayTitle, stripTags, getAuthors, relationLabel, isAllowedMedia, FORMATS_BY_TYPE
    lib/library.js               # catalog pure functions
    hooks/useDebouncedValue.js
    hooks/useMediaSearch.js
    hooks/useMediaDetail.js
    hooks/useLibrary.js
    hooks/useGenres.js
    components/SearchForm.jsx    # query input, type toggle, genre/format/year selects
    components/MediaGrid.jsx
    components/MediaCard.jsx
    components/StatusMessage.jsx # loading / empty / error (+ retry)
    components/LibraryControl.jsx# status select + score select + remove
    pages/ExplorePage.jsx
    pages/DetailPage.jsx
    pages/MyListPage.jsx
    pages/NotFoundPage.jsx
  (tests colocated: src/**/*.test.js)
```

---

### Task 1: Project scaffold, routing shell and tooling

**Files:**
- Create: everything from the Vite React (JavaScript) template, `vite.config.js`, `public/_redirects`, `src/index.css`, `src/main.jsx`, `src/layouts/RootLayout.jsx`, the four `src/pages/*.jsx` as placeholders, `CLAUDE.md`
- Modify: `D:\Dev\.claude\launch.json` (create if missing)

**Interfaces:**
- Produces: routes `/` → `ExplorePage`, `/:type/:id` (type `anime` | `manga`) → `DetailPage`, `/mi-lista` → `MyListPage`, `*` → `NotFoundPage`, all under `RootLayout`. `RootLayout` exposes a live region via React context: `useAnnounce(): (message: string) => void` exported from `src/layouts/RootLayout.jsx`.

- [ ] **Step 1: Scaffold Vite** — run `npm create vite@latest` with the `react` (JavaScript) template in the scratchpad, then copy its files into `D:\Dev\anime-explorer` without touching `docs/`. Delete the template's demo assets and CSS.
- [ ] **Step 2: Install** — `npm i react-router` and `npm i -D tailwindcss @tailwindcss/vite vitest`. Add scripts `"test": "vitest run"` and `"test:watch": "vitest"`.
- [ ] **Step 3: Configure** `vite.config.js` with `react()` and `tailwindcss()` plugins and `test: { environment: 'node' }`. `src/index.css`: `@import "tailwindcss";` plus `@theme` color and font tokens (neutral dark palette, contrast-checked), a visible `:focus-visible` outline, and a `prefers-reduced-motion` block that disables transitions.
- [ ] **Step 4: Router and layout** — `createBrowserRouter` in `src/main.jsx`. `RootLayout`: skip link to `#main`, header with `NavLink`s "Explorar" and "Mi lista", `<main id="main">`, footer "Datos de AniList" linking to https://anilist.co, `<ScrollRestoration />`, and a visually hidden `aria-live="polite"` region fed by `useAnnounce`. `index.html`: `lang="es"`, title "Explorador de anime y manga", meta description.
- [ ] **Step 5: Netlify and preview config** — `public/_redirects` with `/* /index.html 200`. In `D:\Dev\.claude\launch.json` add configuration `"anime-explorer"`: `runtimeExecutable: "npm"`, `runtimeArgs: ["--prefix", "anime-explorer", "run", "dev"]`, `port: 5173`.
- [ ] **Step 6: Project `CLAUDE.md`** in Spanish, following `D:\Dev\CLAUDE.md`'s shape: context (project 2 of the portfolio), stack, link to the spec and plan, global constraints above, definition of done. Note that Claude writes the code and explains the why in commits and README.
- [ ] **Step 7: Verify** — `npm run build` succeeds; `npm test -- --passWithNoTests` exits 0; start the preview, check that `/`, `/mi-lista`, `/anime/1` and `/nope` render their placeholders and that Tab reaches the skip link first.
- [ ] **Step 8: Commit** — `chore: scaffold Vite + React + Tailwind with routing shell`.

---

### Task 2: AniList client, cache and typed errors

**Files:**
- Create: `src/api/anilist.js`, `src/api/anilist.test.js`

**Interfaces:**
- Produces:
  - `class AniListError extends Error { kind: 'rate-limit' | 'not-found' | 'graphql' | 'http' | 'network'; retryAfter: number | null; status: number | null }`
  - `anilistRequest(query: string, variables: object, options?: { signal?: AbortSignal }): Promise<object>` — resolves `json.data`.
  - `cachedRequest(query, variables, options?)` — same contract; caches resolved data in a module-level `Map` keyed by `query + JSON.stringify(variables)`; failures are not cached.
  - `clearCache(): void` (for tests).
  - `AbortError` from `fetch` is re-thrown untouched (callers check `error.name === 'AbortError'`).

- [ ] **Step 1: Write the failing tests** (`vi.stubGlobal('fetch', vi.fn())`, `clearCache()` in `beforeEach`):

```js
test('resolves json.data on 200')                     // expect(await anilistRequest(Q, {})).toEqual({ Page: {} })
test('429 with Retry-After → rate-limit with seconds') // kind 'rate-limit', retryAfter 30 (header '30')
test('429 without Retry-After → retryAfter null')
test('fetch TypeError → network')                     // kind 'network'
test('errors[0].status 404 → not-found')              // body { data: { Media: null }, errors: [{ status: 404, message: 'Not Found.' }] }, HTTP 404
test('other GraphQL errors → graphql')                // HTTP 400, errors: [{ status: 400, message: 'x' }]
test('500 without JSON body → http')                  // kind 'http', status 500
test('AbortError is re-thrown untouched')             // fetch rejects DOMException('aborted','AbortError') → rejects with name 'AbortError'
test('passes the signal to fetch')                    // fetch.mock.calls[0][1].signal === controller.signal
test('cachedRequest hits fetch once for equal args')
test('cachedRequest does not cache failures')         // first call 429, second 200 → fetch called twice, second resolves
```

- [ ] **Step 2: Run** `npm test -- src/api/anilist.test.js` — Expected: FAIL (module not found).
- [ ] **Step 3: Implement** `src/api/anilist.js`. Read the body as JSON only when `content-type` includes `application/json`; classify 429 before GraphQL errors; parse `Retry-After` with `Number.parseInt`, `null` if NaN.
- [ ] **Step 4: Run** the same command — Expected: PASS (11 tests).
- [ ] **Step 5: Commit** — `feat: add AniList client with cache and typed errors` (body: why typed errors and why failures are not cached).

---

### Task 3: Queries, URL params and media helpers

**Files:**
- Create: `src/api/queries.js`, `src/api/search.js`, `src/api/search.test.js`, `src/lib/media.js`, `src/lib/media.test.js`

**Interfaces:**
- Consumes: `cachedRequest` (Task 2).
- Produces:
  - `SEARCH_QUERY` — `Page(page, perPage) { pageInfo { hasNextPage } media(search, type, genre, format, startDate_greater, startDate_lesser, sort, isAdult, genre_not_in) { id type format title { english romaji } coverImage { large } startDate { year } genres isAdult } }`.
  - `DETAIL_QUERY($id)` — `Media(id) { id type format status episodes chapters title { english romaji native } coverImage { extraLarge large } bannerImage description(asHtml: false) startDate { year } genres isAdult studios(isMain: true) { nodes { name } } staff(perPage: 25) { edges { role node { name { full } } } } relations { edges { relationType(version: 2) node { id type format title { english romaji } coverImage { large } genres isAdult } } } }`.
  - `GENRES_QUERY` — `GenreCollection`.
  - `parseSearchParams(params: URLSearchParams): { q: string, type: 'ANIME'|'MANGA', genre: string|null, format: string|null, year: number|null, page: number }`
  - `buildSearchVariables(filters, page: number): object`
  - `fetchSearchPages(filters, pageCount: number, options?: { signal }): Promise<{ items: Media[], hasNextPage: boolean }>` — fetches pages 1..pageCount sequentially with `cachedRequest`, concatenates, drops `!isAllowedMedia`, de-duplicates by `id` (trending order can shift between pages).
  - `media.js`: `displayTitle(title): string`, `stripTags(text: string|null): string`, `getAuthors(media): string[]`, `relationLabel(relationType: string): string`, `isAllowedMedia(media): boolean`, `FORMATS_BY_TYPE: { ANIME: {value,label}[], MANGA: {value,label}[] }`, `mediaPath(media): string` (`/anime/21` or `/manga/30013`).

- [ ] **Step 1: Write the failing tests**

`src/api/search.test.js`:
```js
test('parseSearchParams defaults')            // '' → { q:'', type:'ANIME', genre:null, format:null, year:null, page:1 }
test('parseSearchParams sanitizes junk')      // '?type=movie&page=abc&year=1800' → type 'ANIME', page 1, year null
test('parseSearchParams accepts valid values')// '?q=frieren&type=MANGA&genre=Drama&format=NOVEL&year=2020&page=3'
test('year range is 1940..current year + 1')
test('format not valid for type → null')      // '?type=MANGA&format=TV' → format null
test('buildSearchVariables with query')       // q 'frieren' → search 'frieren', sort ['SEARCH_MATCH']
test('buildSearchVariables under 2 chars → trending') // q 'f' → no search key, sort ['TRENDING_DESC']
test('buildSearchVariables year → fuzzy date range')  // 2020 → startDate_greater 20200000, startDate_lesser 20210000
test('buildSearchVariables always excludes adult')    // isAdult false, genre_not_in ['Ecchi'], perPage 24
test('fetchSearchPages merges, filters and dedupes')  // 2 mocked pages with a repeated id and one Ecchi item → unique allowed items, hasNextPage from last page
```

`src/lib/media.test.js`:
```js
test('displayTitle prefers english, then romaji, then empty')
test('stripTags removes tags, turns <br> into newlines, decodes &amp; &quot; &#039; &lt; &gt;')
test('stripTags(null) → ""')
test('getAuthors manga → Story & Art / Story / Original Creator staff, deduped')
test('getAuthors anime → main studio first, then Original Creator')
test('getAuthors without staff or studios → []')
test('relationLabel maps SEQUEL → "Secuela", unknown → "Relacionado"')
test('isAllowedMedia false for isAdult or Ecchi genre, true otherwise, true when genres missing')
test('mediaPath builds /anime/:id and /manga/:id')
```

- [ ] **Step 2: Run** `npm test -- src/api/search.test.js src/lib/media.test.js` — Expected: FAIL.
- [ ] **Step 3: Implement.** Role matching in `getAuthors` uses `startsWith` (AniList roles can carry suffixes such as "Story (eps 1-3)"). Relation labels: ADAPTATION Adaptación, PREQUEL Precuela, SEQUEL Secuela, PARENT Historia principal, SIDE_STORY Historia paralela, SPIN_OFF Spin-off, ALTERNATIVE Versión alternativa, SUMMARY Resumen, COMPILATION Compilación, CONTAINS Contiene, SOURCE Obra original, CHARACTER Comparte personajes, OTHER Otro. Formats: ANIME → TV (Serie), TV_SHORT (Serie corta), MOVIE (Película), SPECIAL (Especial), OVA, ONA, MUSIC (Video musical); MANGA → MANGA (Manga), NOVEL (Novela ligera), ONE_SHOT (One shot).
- [ ] **Step 4: Run** the same command — Expected: PASS.
- [ ] **Step 5: Smoke-test the real API** — in the browser console of the preview, run `SEARCH_QUERY` and `DETAIL_QUERY` for id 21 through `anilistRequest` and confirm the shapes. Also send ~95 requests in a minute once and record how a 429 arrives (readable status + `Retry-After`, or opaque network error) in the README notes.
- [ ] **Step 6: Commit** — `feat: add AniList queries, URL param parsing and media helpers`.

---

### Task 4: Catalog logic and `useLibrary`

**Files:**
- Create: `src/lib/library.js`, `src/lib/library.test.js`, `src/hooks/useLibrary.js`

**Interfaces:**
- Produces:
  - `LIBRARY_KEY = 'anime-explorer:library:v1'`, `STATUSES = ['PLANNING','CURRENT','COMPLETED','DROPPED']`, `LIKED_MIN_SCORE = 8`
  - `statusLabel(status, type: 'ANIME'|'MANGA'|'ALL'): string` — PLANNING Planeado, CURRENT Viendo/Leyendo (`'ALL'` → "Viendo/Leyendo"), COMPLETED Completado, DROPPED Dropeado.
  - `toSnapshot(media): { id, type, title, coverUrl, format }` (uses `displayTitle`, `coverImage.large`).
  - `upsertEntry(library, snapshot, { status, score }, now: number): Library` — throws `RangeError` on unknown status or score outside `null | 1..10 integer`.
  - `removeEntry(library, id): Library`
  - `filterEntries(library, { tab: 'ALL'|Status|'LIKED', type: 'ALL'|'ANIME'|'MANGA' }): Entry[]` — sorted by `updatedAt` desc.
  - `parseLibrary(raw: string|null): Library` — never throws.
  - `useLibrary(): { library, getEntry(id), saveEntry(media, { status, score }), deleteEntry(id) }` — reads once with `parseLibrary`, writes on change inside `try/catch` (on failure keep working in memory and `console.warn`), syncs other tabs through the `storage` event.

- [ ] **Step 1: Write the failing tests**

```js
test('upsertEntry adds a new entry with snapshot, status, score and updatedAt')
test('upsertEntry updates status/score and bumps updatedAt, keeps snapshot')
test('upsertEntry does not mutate the input library')
test('upsertEntry rejects unknown status')          // 'WATCHING' → RangeError
test('upsertEntry rejects score 0, 11, 7.5 and "8"; accepts null and 1..10')
test('removeEntry removes by id and ignores missing ids')
test('filterEntries by status and type, newest first')
test('filterEntries LIKED returns score >= 8 regardless of status')
test('statusLabel CURRENT → Viendo / Leyendo / Viendo/Leyendo')
test('parseLibrary(null) and invalid JSON → {}')
test('parseLibrary non-object JSON (array, number) → {}')
test('parseLibrary drops entries with bad shape, keeps valid ones')
```

- [ ] **Step 2: Run** `npm test -- src/lib/library.test.js` — Expected: FAIL.
- [ ] **Step 3: Implement** `src/lib/library.js`, then `src/hooks/useLibrary.js` on top of it (`useState` with lazy init, `useEffect` to persist).
- [ ] **Step 4: Run** the same command — Expected: PASS.
- [ ] **Step 5: Commit** — `feat: add personal catalog logic persisted in localStorage` (body: why pure functions, why "Me gustaron" is derived, why the key is versioned).

---

### Task 5: Explore page (search, filters, trending, load more)

**Files:**
- Create: `src/hooks/useDebouncedValue.js`, `src/hooks/useMediaSearch.js`, `src/hooks/useGenres.js`, `src/components/SearchForm.jsx`, `src/components/MediaGrid.jsx`, `src/components/MediaCard.jsx`, `src/components/StatusMessage.jsx`
- Modify: `src/pages/ExplorePage.jsx`

**Interfaces:**
- Consumes: `parseSearchParams`, `fetchSearchPages`, `cachedRequest`, `GENRES_QUERY`, `FORMATS_BY_TYPE`, `displayTitle`, `mediaPath`, `useAnnounce`, `useLibrary` (to show a status badge on cards), `statusLabel`.
- Produces:
  - `useDebouncedValue(value, delayMs): value`
  - `useMediaSearch(filters, pageCount): { items, status: 'loading'|'success'|'error', error: AniListError|null, hasNextPage, retry() }` — one `AbortController` per effect run, aborted in cleanup; `AbortError` ignored.
  - `useGenres(): string[]` — `GenreCollection` minus "Ecchi" and "Hentai"; on failure returns `[]` (the genre select is then hidden).
  - `<StatusMessage kind="loading"|"empty"|"error" error? onRetry? />` — Spanish copy; error copy by `error.kind` (rate-limit message from Global Constraints; network "No pudimos conectarnos con AniList."; not-found "Este título no está disponible."; others "Algo salió mal al consultar AniList."). Shows "Reintentar" for every error kind except not-found.
  - `<MediaCard media libraryEntry? />`, `<MediaGrid items />`.

- [ ] **Step 1: Wire URL ↔ form.** `ExplorePage` reads `parseSearchParams(useSearchParams()[0])`. The text input has local state; its debounced value (400 ms) is written to the URL with `setSearchParams(..., { replace: true })`, removing `q` when under 2 chars and resetting `page`. Type, genre, format and year selects write to the URL immediately (also `replace`) and reset `page`. Changing type clears a format that is not valid for the new type.
- [ ] **Step 2: Results.** `useMediaSearch(filters, filters.page)`. Heading "Tendencias" without query, "Resultados para «q»" with query. Loading → skeleton or `StatusMessage loading`; empty → "No encontramos títulos con esos filtros."; error → `StatusMessage error`. Announce "N resultados" / the error through `useAnnounce`.
- [ ] **Step 3: Load more.** Button "Cargar más" visible when `hasNextPage`; it sets `page + 1` with `replace: true`. While loading more, keep the existing cards on screen (only the button shows "Cargando…").
- [ ] **Step 4: Cards.** Link to `mediaPath(media)`, cover with `alt={title}`, `width`/`height`, `loading="lazy"`, title, year and format label, and a status badge when the title is in the library.
- [ ] **Step 5: Verify in the preview:**
  - typing "frieren" fires one request after the pause (Network panel);
  - typing fast leaves only the last request un-aborted;
  - filters and the URL stay in sync, and reloading `/?q=frieren&type=MANGA` restores the form;
  - "Cargar más" → open a card → Back returns to the same pages and scroll;
  - offline (DevTools) shows the network error with a working "Reintentar";
  - the whole page works with the keyboard only.
- [ ] **Step 6: Commit** — `feat: add explore page with debounced search, filters and load more`.

---

### Task 6: Detail page and first deploy checkpoint

**Files:**
- Create: `src/hooks/useMediaDetail.js`, `src/components/LibraryControl.jsx`
- Modify: `src/pages/DetailPage.jsx`

**Interfaces:**
- Consumes: `cachedRequest`, `DETAIL_QUERY`, `AniListError`, `displayTitle`, `stripTags`, `getAuthors`, `relationLabel`, `isAllowedMedia`, `mediaPath`, `useLibrary`, `toSnapshot`, `STATUSES`, `statusLabel`, `StatusMessage`.
- Produces:
  - `useMediaDetail(id: number): { media, status, error, retry() }` — a fetched media that fails `isAllowedMedia` is reported as `AniListError` kind `'not-found'`.
  - `<LibraryControl media entry? onSave({status, score}) onRemove() />` — labeled status `<select>` (with a "Sin agregar" option), score `<select>` ("Sin puntaje", 1–10), "Quitar de mi lista" button; reused by Task 7.

- [ ] **Step 1: Route checks.** `:type` not `anime`/`manga` or `:id` not a positive integer → render `NotFoundPage`. Fetched `media.type` not matching `:type` → `<Navigate replace to={mediaPath(media)} />`.
- [ ] **Step 2: Detail content.** Cover (`fetchpriority="high"`, no lazy), title (plus `title.native` as a subtitle when present), format, year, episodes/chapters, genres, authors ("Autor" for manga, "Estudio y autor" for anime; hidden when empty), synopsis through `stripTags` rendered in `<p>`s split by blank lines ("Sin sinopsis." when empty). Set `document.title` to "<title> · Explorador de anime y manga".
- [ ] **Step 3: Relations.** Only `isAllowedMedia` nodes; each one is a card linking to `mediaPath(node)` with `relationLabel(edge.relationType)`. The section is hidden when nothing remains.
- [ ] **Step 4: Catalog control.** `LibraryControl` saves through `useLibrary().saveEntry(media, …)`; choosing "Sin agregar" or the remove button deletes. Announce "Guardado en Mi lista" / "Quitado de Mi lista".
- [ ] **Step 5: Verify in the preview:**
  - `/anime/21`, `/manga/30013`, `/manga/21` (redirects to `/anime/21`), `/anime/abc` (404) and `/anime/999999999` ("no disponible") all behave as described;
  - relation links navigate;
  - the status and score survive a reload.
- [ ] **Step 6: Commit** — `feat: add detail page with relations and catalog control`.
- [ ] **Step 7: Deploy checkpoint (needs Luciano).** Ask Luciano before creating the GitHub repository and the Netlify site. They are public and use his accounts. Then push and deploy (build `npm run build`, publish `dist`). This is the Wednesday 9/12 cut-rule checkpoint: if search and detail aren't live by then, cut, in this order, the year filter, then the format filter, then "Cargar más".

---

### Task 7: Mi lista page

**Files:**
- Modify: `src/pages/MyListPage.jsx`

**Interfaces:**
- Consumes: `useLibrary`, `filterEntries`, `statusLabel`, `STATUSES`, `LIKED_MIN_SCORE`, `LibraryControl`, `mediaPath`, `useAnnounce`.

- [ ] **Step 1: Tabs and type filter in the URL** (`?tab=ALL|PLANNING|CURRENT|COMPLETED|DROPPED|LIKED&type=ALL|ANIME|MANGA`, invalid values → `ALL`). Tabs: Todos, Planeado, `statusLabel('CURRENT', type)`, Completado, Dropeado, Me gustaron, each with its count. Use buttons with `aria-pressed` or a proper tablist with arrow-key support.
- [ ] **Step 2: List.** Each row shows the cover, the title linking to the detail, the format, and a `LibraryControl` to edit status, score or remove inline, from the stored snapshot only (no API calls). Announce changes.
- [ ] **Step 3: Empty states.** Empty library → "Todavía no agregaste nada." with a link to Explorar. Empty tab → "No hay títulos en esta sección."
- [ ] **Step 4: Verify in the preview:**
  - add 3 titles with different statuses and scores from the detail page;
  - check counts, filters, "Me gustaron" (only score ≥ 8) and the "Viendo"/"Leyendo" label as the type changes;
  - check that inline edits persist after a reload;
  - corrupt the key in DevTools (`localStorage.setItem('anime-explorer:library:v1','{')`), reload, and confirm the empty list with no crash.
- [ ] **Step 5: Commit** — `feat: add my list page with status tabs and liked filter`.

---

### Task 8: Polish, accessibility, Lighthouse and README

**Files:**
- Modify: components as needed, `index.html`
- Create: `README.md`, `docs/screenshots/*.png`

- [ ] **Step 1: Responsive pass** at 375 px, 768 px and 1280 px: grid columns, tap targets ≥ 44 px, no horizontal scroll.
- [ ] **Step 2: Accessibility pass:**
  - keyboard-only run through search → detail → save → Mi lista;
  - focus visible everywhere;
  - contrast of every token pair checked (≥ 4.5:1);
  - with reduced motion enabled, nothing animates.
- [ ] **Step 3: Meta:** description, Open Graph title, description and image, favicon, `theme-color`.
- [ ] **Step 4: Lighthouse** in Chrome DevTools on the deployed URL (mobile). Target 90+ in all four categories. Fix what's below and record the final scores.
- [ ] **Step 5: README (Spanish):**
  - problem, solution, demo and repo links, stack;
  - "Decisiones": AniList vs Jikan; own hook vs TanStack Query; debounce; `AbortController`; cache; 429 handling and what the real-API test showed; catalog as pure functions; "Me gustaron" derived from the score; versioned localStorage key; URL as source of truth; adult-content filter; no `dangerouslySetInnerHTML`;
  - "Alcance" (what is out and that login and multi-device belong to project 3);
  - "Próximos pasos" (TanStack Query, export/import);
  - how to run it and the tests;
  - Lighthouse scores;
  - screenshots (mobile and desktop);
  - attribution to AniList;
  - Figma link placeholder.
- [ ] **Step 6: Verify** — `npm test` and `npm run build` pass. Check the definition of done in the project `CLAUDE.md` item by item.
- [ ] **Step 7: Commit** — `docs: add README with decisions, scope and Lighthouse scores`.
