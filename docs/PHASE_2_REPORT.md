# Phase 2 Report — Stitch Design Integration

Date: 2026-12-22
Workspace: `C:\project\ANALYSIS`

## 1. Archive Extraction & Preservation

- **Original ZIP:** `design/stitch/stitch_bgmi.zip`
  - Size: `1,409,413` bytes
  - SHA-256 (before & after): `E709B1C375C4709F5E05BE3B5820B219DE5CB4AB47DFBE3D527FE65CEF37D141` (unchanged)
- **Extracted To:** `design/stitch/extracted/stitch_bgmi/`
- **Path Traversal Audit:** SAFE (0 unsafe entries)
- **Full Audit Document:** [docs/PHASE_2_STITCH_AUDIT.md](PHASE_2_STITCH_AUDIT.md)

## 2. Design System Integration

Implemented inside `frontend/src/styles/`:
- `tokens.css` — Centralized Stitch design tokens (`#101418` background, `#0B0E13` sidebar, `#191C21` cards, `#2563EB` primary container, `#B4C5FF` primary accent, `#4CD7F6` secondary cyan, semantic status tokens, `240px` sidebar, `64px` topbar, `1440px` max content width, spacing/radii/motion scale).
- `global.css` — Resets, `Inter` / `Source Code Pro` local system font fallbacks (zero Google Fonts CDN), `tabular-nums`, accessible focus outlines, subtle dark scrollbars.
- `layout.css` — Fixed `240px` desktop sidebar, sticky `64px` topbar, responsive slide-over drawer at `<=1024px`, fluid multi-column grids.
- `components.css` — Reusable buttons, cards, KPI cards, badges, status dots, filter bars, pills, tabs, tables, forms, modals, popovers, tactical map canvas shell, and settings metric tiles.

Zero external CDN dependencies (`cdn.tailwindcss.com`, `fonts.googleapis.com`, `Material Symbols`) remain in `frontend/src`, `frontend/index.html`, or the production `frontend/dist/` bundle. Icons use locally installed `lucide-react`.

## 3. React Architecture & Screens Implemented

| Screen | Route | Component | Highlights |
|---|---|---|---|
| Dashboard | `/` | `pages/DashboardPage.tsx` | Welcome header + 4 quick-action CTAs, 4 KPI cards, Placement & Points Trends line chart, Team Performance Comparison stacked horizontal bars, Points Distribution 3-segment stacked column chart (with honest WWCD scoring footnote), Match Activity bar chart, Recent Match Analysis table (`M-048` format), Recent Activity panel |
| Tournaments | `/tournaments` | `pages/TournamentsPage.tsx` | 4 KPI cards, live search + status pills (`All`, `Active`, `Upcoming`, `Completed`) + season select, 8-row registry table, row detail modal, deferred `Create Tournament` modal |
| Teams | `/teams` | `pages/TeamsPage.tsx` | 4 KPI cards, live search + tier pills (`All`, `Tier-1`, `Tier-2`, `Scrims`) + tournament select, 8 fictional sample squads with monogram tiles and SVG sparklines, detail modal, deferred `Add Team` modal |
| Match Analysis | `/match-analysis` | `pages/MatchAnalysisPage.tsx` | Lean workbench (NO compulsory Tactical Objectives & Field Notes, NO compulsory Map Dimensions), canonical 9-map dropdown from `@bgmi/shared`, standardized `M-XXX` ID formatting, live 10-point BGMI calculation preview, in-memory session event log, clickable 8-squad lobby table loading into Focus Team editor, deferred `Save Analysis` modal |
| Tactical Map | `/tactical-map` | `pages/TacticalMapPage.tsx` | Canonical 9-map selector, team selector, layer toggles (`Paths`, `Zones`, `POIs`), tool preview selector, zoom controls (`75%–175%` + reset), pure-vector Erangel SVG silhouette (zero remote tiles), honest deferred placeholder for other maps, clickable marker list & legend |
| Player Analysis | `/player-analysis` | `pages/PlayerAnalysisPage.tsx` | Live search + role pills (`All`, `IGL`, `Assaulter`, `Support`, `Sniper`) + team select, 8 fictional sample players with sparklines, selectable player detail card (KPIs, trend chart, `M-XXX` match log), side-by-side Player Comparison bars + overlay line chart |
| Reports | `/reports` | `pages/ReportsPage.tsx` | 4 category tabs, 5-control filter bar (canonical 9-map dropdown), Report Preview card with grouped bar chart, average placement trend line chart, filtered table, deferred `Export Excel` modal |
| Settings | `/settings` | `pages/SettingsPage.tsx` | Live runtime status from `GET /api/system/info` (`better-sqlite3`, SQLite `3.54.1`, Node `v26.13.0`, API status), canonical 9-map catalog from `GET /api/maps/catalog` honestly labeled `Catalog Only`, UI preview preference toggles, deferred `Save Preferences` / `Backup` / `Restore` / `Verify All` notices |

### Shared Layout & Reusable Components
- `app/routes.ts` — History API client-side router (no full-page reloads)
- `components/layout/AppShell.tsx` — Persistent sidebar, sticky topbar, live backend status footer dot, responsive mobile drawer, `Ctrl+K` Global Quick Search modal, Notification popover
- `components/ui/index.tsx` — `Button`, `Badge`, `KpiCard`, `Card`, `SearchInput`, `NoticeBanner`, `Modal`
- `components/charts/Charts.tsx` — `LineChart`, `StackedColumnChart`, `ActivityStackedBars`, `Sparkline`, `GroupedBarChart`
- `hooks/useSystemStatus.ts` — Loads `/api/health`, `/api/system/info`, and `/api/maps/catalog` with `AbortController` and retry
- `data/demoData.ts` — Clearly labelled fictional sample data using canonical `MAP_CATALOG` and standardized `M-XXX` match IDs

## 4. Stitch Inconsistencies Resolved

1. **Map catalogs unified:** All screens now use `@bgmi/shared`'s canonical 9-map catalog (Erangel, Miramar, Sanhok, Vikendi, Nusa, Karakin, Livik, Rondo, Custom).
2. **Match IDs standardized:** All screens use `M-XXX` (e.g., `M-048`, `M-014`, `M-009`) instead of mixing `BGIS-M14`, `M14`, and `M-048`.
3. **Points Distribution honesty:** Retained the 3-segment visual layout while labeling the third segment `WWCD Share*` with a clear footnote noting official 10-point BGMI scoring folds WWCD into Placement (10 pts for #1).
4. **Fictional sample names:** Replaced real esports org/player names with clearly labelled fictional squads and players.
5. **No fake persisted state:** Settings displays live Phase 1 backend/SQLite metadata and `Catalog Only` map entries rather than hardcoded `14.8 MB` / `Loaded`.
6. **Honest controls:** Quick Search (`Ctrl+K`) and Notification Bell work cleanly as UI overlays; persistence/export/backup/asset-verification actions show explicit deferred-feature modals rather than fake success messages.

## 5. Missing Stitch Assets

- `components/*.html` sticker sheet files referenced in `bgmi_analyst_hq_design_system.md` are absent from the ZIP.
- No local `.woff2`/`.ttf` font files or raster map images are included.

## 6. Bug Discovered & Fixed During Verification

- **`scripts/dev.mjs` Windows stdin contention:** When spawning both `vite` and `tsx watch` via `cmd.exe /d /s /c npm` with inherited `stdin`, Vite hung silently without binding `127.0.0.1:5173`. Changing child `stdio` to `['ignore', 'inherit', 'inherit']` resolved it immediately — Vite now binds `http://127.0.0.1:5173/` in `~203 ms` alongside the backend on `http://127.0.0.1:3001/`.

## 7. Verification Results

| Check | Command / Method | Result |
|---|---|---|
| Typecheck | `npm run typecheck` | Pass (`@bgmi/shared`, `@bgmi/backend`, `@bgmi/frontend`) |
| Lint | `npm run lint` | Pass (0 errors, 0 warnings) |
| Unit / Integration Tests | `npm test` | Pass — Backend: `9/9`, Frontend: `6/6` (`15/15` total) |
| Production Build | `npm run build` | Pass (`frontend/dist`: `0.40 kB` HTML, `24.74 kB` CSS, `408.46 kB` JS) |
| External CDN Audit | Scanned `frontend/src`, `index.html`, `frontend/dist` | Pass — `0` external CDN references |
| Live Dual Server & API Proxy | `node scripts/dev.mjs` live HTTP probe | Pass — `/`, `/tournaments`, `/settings`, `/api/health`, `/api/system/info`, `/api/maps/catalog` all returned HTTP `200` |
| Backend Preservation | `git diff backend/ shared/` | Clean — zero modifications |
| Chrome Visual Inspection | Isolated headless Chrome CDP (`1440×900` + `1024×768`) | **Pass** — All 8 screens captured and visually inspected against Stitch PNG references; `consoleErrorsCount: 0`, `failedResponses: []`, `externalRequests: []`, `brokenImages: 0`, zero horizontal overflow (`1432 <= 1440` and `1016 <= 1024`). |

### Minor Visual & Runtime Issues Caught and Fixed During Inspection
1. **`ReportsPage.tsx` duplicate heading word:** Fixed `Match Report Report` → `Match Performance Report` using an explicit `REPORT_HEADINGS` map.
2. **`components.css` pill icon alignment:** Added `display: inline-flex; align-items: center;` to `.pill` so Tactical Map tool icons align vertically with their labels.
3. **`frontend/index.html` favicon 404:** Added a local inline SVG crosshair favicon (`data:image/svg+xml`) to eliminate the `/favicon.ico` HTTP 404 console error.

## 8. How to Run Locally

```powershell
npm run dev
```

Open `http://127.0.0.1:5173` (backend runs on `http://127.0.0.1:3001`).

## 9. Deferred to Later Phases

- SQLite domain schema & migrations (tournaments, teams, players, matches, events, tactical map markers)
- CRUD persistence, scoring engine persistence, Excel/PDF exports, local backups/restore
- Local tactical map image upload and interactive route/pin/zone editing
