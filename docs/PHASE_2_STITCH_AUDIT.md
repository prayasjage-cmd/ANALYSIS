# Phase 2 — Stitch Design Audit

Date: 2026-12-22
Source Archive: `design/stitch/stitch_bgmi.zip` (`1,409,413` bytes, SHA-256: `E709B1C375C4709F5E05BE3B5820B219DE5CB4AB47DFBE3D527FE65CEF37D141`)
Extracted To: `design/stitch/extracted/` (path traversal check: **SAFE, 0 unsafe entries**)

> The original ZIP archive remains untouched and unmodified.

## 1. Extracted Folder Structure

```text
design/stitch/extracted/stitch_bgmi/
├── bgmi_analyst_hq_design_system.md          (8,519 bytes)
├── bgmi_analyst_hq_dashboard/
│   ├── code.html                             (91,407 bytes)
│   └── screen.png                            (243,502 bytes)
├── bgmi_analyst_hq_tournaments/
│   ├── code.html                             (68,229 bytes)
│   └── screen.png                            (162,205 bytes)
├── bgmi_analyst_hq_teams/
│   ├── code.html                             (87,056 bytes)
│   └── screen.png                            (154,893 bytes)
├── bgmi_analyst_hq_match_analysis/
│   ├── code.html                             (61,940 bytes)
│   └── screen.png                            (161,144 bytes)
├── bgmi_analyst_hq_tactical_map/
│   ├── code.html                             (55,316 bytes)
│   └── screen.png                            (183,034 bytes)
├── bgmi_analyst_hq_player_analysis/
│   ├── code.html                             (54,994 bytes)
│   └── screen.png                            (188,501 bytes)
├── bgmi_analyst_hq_reports/
│   ├── code.html                             (46,972 bytes)
│   └── screen.png                            (133,806 bytes)
└── bgmi_analyst_hq_settings/
    ├── code.html                             (41,484 bytes)
    └── screen.png                            (157,159 bytes)
```

Total: 1 design system Markdown doc, 8 standalone HTML prototype files, 8 PNG reference renders.

## 2. Screen Inventory

| # | Screen | Route | Primary Purpose | Key Visual Sections |
|---|---|---|---|---|
| 1 | Dashboard | `/` | Analyst overview | Welcome header + 4 quick-action CTAs, 4 KPI cards, Placement & Points Trends line chart, Team Performance Comparison horizontal stacked bars, Points Distribution stacked column chart, Match Activity bar chart, Recent Match Analysis table, Recent Activity rail |
| 2 | Tournaments | `/tournaments` | Tournament registry | Header + Create Tournament CTA, 4 KPI cards, search/status-pill/season filter bar, 8-row tournament table with Open links |
| 3 | Teams | `/teams` | Team roster & performance | Header + Add Team CTA, 4 KPI cards, search/tier-pill/tournament filter bar, 8-row team table with monogram badges, sparklines, View links |
| 4 | Match Analysis | `/match-analysis` | Match workbench | Header + New Match / Save Analysis CTAs, Match Identification form, Placement/Kills/Points card, Match Event Summary log, 4 focus KPI cards, Match Results Table (8 squads, clickable focus row) |
| 5 | Tactical Map | `/tactical-map` | Map workspace preview | Toolbar (Map, Team, Layers: Paths/Zones/POIs, Place tools), SVG tactical map canvas with zoom/reset controls, Event List panel, Map Legend panel |
| 6 | Player Analysis | `/player-analysis` | Player directory & comparison | Search/role-pill/team filter bar, Player Directory table (8 rows with sparklines), selected player detail card (KPIs, trend SVG, match log), Player Comparison panel (side-by-side bars + overlay line chart) |
| 7 | Reports | `/reports` | Reports & preview | Header + Preview Ready badge + Export Excel button, category tabs, 5-control filter bar, Report Preview card with Points Composition bar chart, Average Placement Trend line chart, 6-row preview table |
| 8 | Settings | `/settings` | Local workspace settings | Header + Save Preferences CTA, General Preferences, Theme Preferences, Application Information, Local Data Storage, Backup & Restore, Map Asset Management |

## 3. Design Tokens (Verified Against `bgmi_analyst_hq_design_system.md`)

All reference values matched the extracted design system document verbatim:

### Color Palette
- **Ground & Surfaces:**
  - `surface-container-lowest` (Sidebar): `#0B0E13`
  - `background` / `surface`: `#101418`
  - `surface-container-low` (Cards): `#191C21`
  - `surface-container` (Elevated/table header): `#1D2025`
  - `surface-container-high`: `#272A2F`
  - `surface-container-highest`: `#32353A`
  - `surface-bright`: `#36393F`
- **Brand & Accents:**
  - `primary-container`: `#2563EB` (`on-primary-container`: `#EEEFFF`)
  - `primary`: `#B4C5FF` (`on-primary`: `#002A78`)
  - `secondary`: `#4CD7F6` (`on-secondary`: `#003640`)
  - `tertiary`: `#FFB596` (`tertiary-container`: `#BC4800`)
- **Semantic Status:**
  - `success`: `#4EDEA3` (`success-container`: `#005236`, `on-success-container`: `#6FFBBE`)
  - `warning`: `#FFB95F` (`warning-container`: `#653E00`, `on-warning-container`: `#FFDDB8`)
  - `error`: `#FFB3AD` (`error-container`: `#930013`, `on-error-container`: `#FFDAD7`)
- **Text & Borders:**
  - `on-surface` / `on-background`: `#E1E2E9`
  - `on-surface-variant`: `#C3C6D7`
  - `outline`: `#8D90A0`
  - `outline-variant`: `#434655`

### Typography
- **UI font:** `Inter` (referenced via Google Fonts CDN in prototype — **not bundled locally**; replaced with local system stack prioritizing installed `Inter` with `ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif` fallback).
- **Mono/numeric font:** `Source Code Pro` (referenced via Google Fonts CDN — **not bundled locally**; replaced with `'Source Code Pro', ui-monospace, 'Cascadia Mono', Consolas, monospace` fallback + `font-variant-numeric: tabular-nums`).
- **Scale:** `display-lg` 36/44 (-0.5px, 700), `headline-lg` 24/32 (-0.25px, 600), `headline-md` 18/26 (-0.15px, 600), `title-md` 15/22 (600), `body-md` 14/20, `body-sm` 13/18, `label-lg` 13/18 (500), `label-md` 12/16 (500), `label-sm` 12/14 (600), `mono-sm` 12/16 (500).

### Layout, Radius, Spacing & Motion
- **Desktop reference width:** `1440px`
- **Sidebar width:** `240px` (`w-60`), fixed on desktop with `1px` right border (`#434655` / subtle alpha hairline).
- **Topbar height:** `64px` (`h-16`), sticky.
- **Page padding:** `24px`, card gutters `16px–24px`, `4px/8px` grid.
- **Radii:** `sm: 4px`, `default: 6px`, `md: 8px`, `lg: 12px`, `xl: 16px`, `full: 9999px`.
- **Elevation:** Flat tonal surface stepping + `1px` hairline borders (no glassmorphism, no neon glows, no gradients).
- **Motion:** `120ms ease-out` state transitions, `200ms cubic-bezier(0.2, 0, 0, 1)` surface enter.

## 4. Available vs. Missing Assets

### Available
- Pure vector inline SVG map silhouette (Erangel island outline, bridges, grid, POIs, zone circles, rotation path) in `bgmi_analyst_hq_tactical_map/code.html`.
- Pure vector inline SVG sparklines and charts across Dashboard, Teams, Player Analysis, and Reports.
- 8 PNG reference renders (`screen.png`).

### Missing Assets (Documented, Not Fabricated)
- **`components/*.html` sticker sheet files:** Referenced in `bgmi_analyst_hq_design_system.md` (`badge.html`, `button.html`, `card.html`, `searchbar.html`, `table.html`), **not included** in the ZIP.
- **Local font files:** No `.woff2` / `.ttf` files for `Inter` or `Source Code Pro`.
- **Raster images / map tiles:** Zero `<img>` tags and zero map PNG/WebP tiles exist in the archive.
- **Relative HTML links:** Prototype screens link to `../tournaments/Tournaments.html`, etc., which do not exist in the ZIP structure (replaced by React client-side routing).

## 5. External CDN References Found (Removed in Implementation)

Every single `code.html` file contains these four external CDN references:
1. `https://cdn.tailwindcss.com?plugins=forms,container-queries`
2. `https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap`
3. `https://fonts.googleapis.com/css2?family=Source+Code+Pro:wght@500&display=swap`
4. `https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block`

None of these are carried into the React app. Styling uses local CSS tokens and stylesheets, icons use locally installed `lucide-react`, and typography uses system fallbacks.

## 6. Inconsistencies Across Stitch Screens & Resolution Plan

| # | Inconsistency | Found In Stitch | Resolution in Phase 2 |
|---|---|---|---|
| 1 | **Map catalog differs per screen** | Dashboard/Reports: 4 maps; Match Analysis: 5 (+Rondo); Tactical Map: 7 (no Rondo/Custom); Settings dropdown: 4; Settings asset list: 7 (grouped Nusa/Karakin/Livik, no Rondo/Custom) | Use canonical `MAP_CATALOG` (all 9 maps incl. Rondo and Custom) from `@bgmi/shared` across all screens |
| 2 | **Match ID formats differ** | Dashboard: `M-048`; Match Analysis: `BGIS-M14`; Player Analysis & Reports: `M9`–`M14` | Standardize display IDs to `M-XXX` (e.g. `M-048`, `M-014`, `M-009`) everywhere |
| 3 | **WWCD Bonus in Points Distribution** | Dashboard stacked bars split `Placement`, `Finishes`, and `WWCD Bonus` separately | Keep visual 3-segment stacked bar aesthetic while honestly labeling `WWCD Share (in #1 Place)*` with a footnote stating official 10-point scoring folds WWCD into Placement (10 pts for #1) |
| 4 | **Real esports team & player names** | Stitch uses real org/player names | Replace with clearly labelled **fictional illustrative demo teams and players** (keeping initials badges, tags, counts, and visual layout) per project rules |
| 5 | **Settings claims fake persisted state** | Stitch displays `Database Size: 14.8 MB`, `412 records`, and `Loaded` for map assets | Display live Phase 1 data from `GET /api/system/info` and `GET /api/maps/catalog`; mark backup/restore/save-to-DB/asset-verification as deferred honestly |
| 6 | **Non-functional prototype controls** | Create Tournament, Add Team, Save Analysis, Export Excel, Verify All, Notification Bell, Global Search | Provide honest UI-only interactions (search modal/filter, notification preview popover, deferred action notices/modals clearly stating nothing is persisted to SQLite in Phase 2) |
| 7 | **Sidebar footer badge** | Prototype shows static green `SQLite Local Store` dot | Bind to real Phase 1 `GET /api/health` + `GET /api/system/info` status so the dot reflects live backend connectivity |

## 7. Proposed React Component Architecture

Inside existing `frontend/src/` workspace (preserving `@bgmi/shared` and `@bgmi/backend`):

- `styles/tokens.css` — Centralized Stitch CSS custom properties (colors, type, spacing, radii, motion)
- `styles/global.css` — Base resets, typography helpers, `tabular-nums`, focus styles, scrollbar
- `styles/layout.css` — Shell, sidebar (`240px`), topbar (`64px`), mobile drawer, responsive grids
- `styles/components.css` — Buttons, cards, KPI cards, badges, forms, tables, modals, tabs, tooltips
- `app/routes.ts` — Route metadata and client-side History API router hook (`useAppRouter`)
- `app/App.tsx` — Root shell + route switcher + global search & notification UI overlays
- `components/layout/` — `AppShell`, `Sidebar`, `Topbar`, `PageHeader`
- `components/ui/` — `Button`, `Card`, `KpiCard`, `Badge`, `StatusDot`, `FilterBar`, `SearchInput`, `Tabs`, `Select`, `DeferredNoticeModal`, `EmptyState`
- `components/charts/` — Pure SVG reusable charts (`LineChart`, `StackedBarChart`, `StackedColumnChart`, `VerticalBarChart`, `Sparkline`, `HorizontalCompareBar`)
- `components/tables/` — `DataTable` styling helpers
- `data/demoData.ts` — Clearly labelled illustrative sample datasets (standardized `M-XXX` IDs, fictional teams/players, canonical 9-map catalog from `@bgmi/shared`)
- `pages/` — `DashboardPage`, `TournamentsPage`, `TeamsPage`, `MatchAnalysisPage`, `TacticalMapPage`, `PlayerAnalysisPage`, `ReportsPage`, `SettingsPage`
