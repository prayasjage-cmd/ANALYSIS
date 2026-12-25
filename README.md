# BGMI Analyst HQ

A professional, **local-first** BGMI/PUBG esports analysis workstation running directly on Windows 11.

> **Current Status:** Phase 3 — Database Architecture is implemented (`001_initial_schema.sql`, checksummed migration runner, idempotent 9-map seed, shared Zod 4 entity schemas, typed repositories, and centralized `DatabaseManager` with WAL + foreign keys). Full domain CRUD APIs, exports, and map editing remain deferred to later phases. See [docs/DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md).

## Architecture Overview

BGMI Analyst HQ uses an npm workspaces monorepo with strict logical separation:

- **`frontend/`** (`@bgmi/frontend`): React + TypeScript + Vite web interface (minimal technical status shell in Phase 1).
- **`backend/`** (`@bgmi/backend`): Node.js + Express + TypeScript API server bound strictly to `127.0.0.1`.
- **`shared/`** (`@bgmi/shared`): Shared Zod schemas, inferred TypeScript contracts, and canonical constants (including the 9-map catalog).
- **`database/migrations/`**: Reserved for future versioned SQLite migration scripts.
- **`storage/maps/`**: Reserved for future local tactical map assets (ignored in Git except `.gitkeep`).
- **`exports/`**: Reserved for future local exports (ignored in Git except `.gitkeep`).
- **`design/stitch/stitch_bgmi.zip`**: Original Stitch visual design archive (preserved untouched for Phase 2).
- **`docs/`**: Architecture and phase verification reports.
- **`scripts/`**: Local development runner and SQLite driver compatibility probe.

No cloud databases, Firebase/Supabase, external APIs, CDN assets, or authentication exist in this foundation.

## Technology Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js `v26.13.0` (Windows 11 x64) |
| Package manager | npm `11.20.0` (workspaces) |
| Frontend | React `19.3.1`, TypeScript `5.9.3`, Vite `8.4.5`, `lucide-react` `1.95.0` |
| Backend | Express `5.3.0`, TypeScript `5.9.3`, `tsx` `4.23.16`, `dotenv` `18.0.10` |
| Validation & Contracts | Zod `4.6.7` |
| Database | SQLite via `better-sqlite3` `13.2.0` (SQLite `3.54.1`) |
| Testing & Lint | Vitest `5.1.2`, Supertest `7.3.2`, Testing Library, ESLint `10.17.0` |

## Folder Structure

```text
ANALYSIS/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── database/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── app.ts
│   │   ├── app.test.ts
│   │   └── server.ts
│   ├── package.json
│   ├── tsconfig.json
│   └── vitest.config.ts
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── features/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── styles/
│   │   ├── types/
│   │   ├── App.tsx
│   │   ├── App.test.tsx
│   │   ├── main.tsx
│   │   └── vite-env.d.ts
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── shared/
│   ├── src/
│   │   ├── constants/
│   │   ├── schemas/
│   │   ├── types/
│   │   └── index.ts
│   ├── package.json
│   └── tsconfig.json
├── database/migrations/
├── storage/maps/
├── exports/
├── design/stitch/stitch_bgmi.zip
├── docs/
│   ├── ARCHITECTURE.md
│   └── PHASE_1_REPORT.md
├── scripts/
│   ├── dev.mjs
│   └── probe-sqlite.mjs
├── .env.example
├── .gitignore
├── eslint.config.mjs
├── package.json
├── package-lock.json
└── README.md
```

## Prerequisites

- **Windows 11, 64-bit**
- **Node.js 26.x** (`node --version`)
- **npm 10+** (`npm --version`)

## Installation

```powershell
npm install
```

Optionally copy `.env.example` to `.env` to override defaults (do not commit `.env`).

## Development

Start both the backend (`http://127.0.0.1:3001`) and frontend (`http://127.0.0.1:5173`) together:

```powershell
npm run dev
```

You can also run them individually:

```powershell
npm run dev:backend
npm run dev:frontend
```

Vite proxies `/api` requests from `127.0.0.1:5173` to `127.0.0.1:3001` during development.

## Build, Typecheck, Lint, and Test

```powershell
npm run typecheck
npm run lint
npm test
npm run build
```

## SQLite Driver Decision & Probe

Run the live compatibility probe at any time:

```powershell
npm run probe:sqlite
```

Tested on Node.js `v26.13.0` (`win32`, `x64`, `NODE_MODULE_VERSION=147`):

- **`better-sqlite3` (`13.2.0`) — Selected:** Passed temp-DB create/table/insert/read/verify/close test (SQLite `3.54.1`).
- **`node:sqlite` (built-in) — Verified Fallback:** Also passed temp-DB create/table/insert/read/verify/close test (SQLite `3.54.0`).

Database access is isolated behind the `DatabaseProvider` / `DatabaseConnection` interfaces in `backend/src/database/`.

## Stitch Design Archive

The original Stitch design bundle is preserved untouched at:

`design/stitch/stitch_bgmi.zip`

It contains 8 screen designs (`dashboard`, `tournaments`, `teams`, `match_analysis`, `tactical_map`, `player_analysis`, `reports`, `settings`) and `bgmi_analyst_hq_design_system.md` for Phase 2 integration.

## Deferred to Later Phases

The following are intentionally out of scope for Phase 1:

- Stitch screen & design-system integration (Phase 2)
- Application database schema & migrations (tournaments, teams, players, matches, scoring, tactical maps)
- CRUD workflows, scoring engine, tactical map rendering & uploads, routes/zones/markers
- Timeline events, fight/team/player intelligence, reports, charts, Excel/PDF export
- Backup/restore, AI features, video analysis, authentication, cloud sync, desktop packaging
