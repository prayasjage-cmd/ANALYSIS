# BGMI Analyst HQ — Architecture (Phase 1)

## 1. Core Architectural Principles

- **Local-first, single-user:** Everything runs locally on Windows 11 with no cloud services, remote databases, external APIs, CDN assets, or authentication.
- **Strict TypeScript throughout:** Frontend, backend, and shared contracts share strict compiler checks (`strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`).
- **Clear workspace boundaries:** npm workspaces separate `@bgmi/shared`, `@bgmi/backend`, and `@bgmi/frontend`.

## 2. Package Responsibilities

### `@bgmi/shared` (`shared/`)
Single source of truth for:
- Application constants (`APP_NAME`, `API_VERSION`, local loopback defaults)
- Canonical map catalog (`MAP_IDS`, `MAP_CATALOG` with stable string IDs: `erangel`, `miramar`, `sanhok`, `vikendi`, `nusa`, `karakin`, `livik`, `rondo`, `custom`)
- Zod schemas (`serverEnvSchema`, `healthResponseSchema`, `systemInfoResponseSchema`, `mapCatalogResponseSchema`, `apiErrorResponseSchema`)
- Inferred TypeScript API contract types

### `@bgmi/backend` (`backend/`)
Express 5 + TypeScript server structured by responsibility:
- `src/config/env.ts`: Loads `.env` (optional) via `dotenv` and validates `process.env` with `serverEnvSchema`. Throws `ConfigValidationError` on invalid values and fails startup clearly.
- `src/database/types.ts`: Driver-independent `DatabaseProvider` and `DatabaseConnection` interfaces.
- `src/database/betterSqlite3Provider.ts`: Isolated `better-sqlite3` adapter (WAL mode, `foreign_keys = ON`, automatic directory creation for file-backed DBs).
- `src/database/index.ts`: Composition factory (`createDatabaseProvider()`).
- `src/services/systemService.ts`: Business logic for health, system info, and map catalog responses.
- `src/routes/`: Thin Express routers (`/api/health`, `/api/system/info`, `/api/maps/catalog`).
- `src/middleware/`: Request logging with `X-Request-Id`, consistent 404 handler, and centralized JSON error middleware.
- `src/app.ts` / `src/server.ts`: App factory (testable via Supertest) separated from process startup and graceful `SIGINT`/`SIGTERM` shutdown.

### `@bgmi/frontend` (`frontend/`)
React 19 + TypeScript + Vite client:
- `src/lib/apiClient.ts`: Reusable typed fetch client reading `VITE_API_BASE_URL` (default `/api`), validating responses against `@bgmi/shared` Zod schemas, and throwing `ApiClientError` for network, HTTP, non-JSON, or schema errors.
- `src/hooks/useBackendHealth.ts`: Health check lifecycle with `AbortController` cleanup and retry support.
- `src/components/`, `src/features/`, `src/app/`: Minimal technical shell for Phase 1; prepared for Phase 2 Stitch UI integration.
- Uses only locally bundled code, system fonts, and `lucide-react` icons — zero external CDN dependencies.

## 3. API Surface (Phase 4)

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/health` | Service status, app name, environment, ISO timestamp |
| `GET` | `/api/system/info` | App name, API version, Node.js runtime version, `localFirstMode`, SQLite driver status (no paths, secrets, or env vars) |
| `GET` | `/api/maps/catalog` | Canonical 9-entry BGMI map catalog with stable IDs |
| `GET` | `/api/tournaments` | Filtered, sorted, paginated tournaments from SQLite (excludes archived by default) |
| `POST` | `/api/tournaments` | Create tournament (Zod + SQLite calendar-date & range validation) |
| `GET` | `/api/tournaments/:id` | Retrieve single tournament by ID |
| `PUT` | `/api/tournaments/:id` | Full-resource update of editable tournament fields |
| `PATCH` | `/api/tournaments/:id/status` | Controlled status transition (`upcoming \| active \| completed \| cancelled`) |
| `PATCH` | `/api/tournaments/:id/archive` | Idempotent non-destructive archival (`archived_at`) |
| `*` | Unknown routes | Structured HTTP `404` JSON response (`error.code = "NOT_FOUND"`) |

## 4. Local Security Strategy

- `serverEnvSchema` restricts `HOST` to loopback addresses only (`127.0.0.1`, `localhost`, or `::1`), rejecting bindings such as `0.0.0.0`.
- Default development bindings:
  - Backend: `http://127.0.0.1:3001`
  - Frontend: `http://127.0.0.1:5173` (strict port, proxying `/api` to `127.0.0.1:3001`)
- `x-powered-by` header disabled.
- Request logger records method, URL, status, duration, and generated `requestId` only (no headers, bodies, or secrets).
- `/api/system/info` intentionally omits filesystem paths, environment variables, and machine-identifying details.

## 5. Local Database & Future Migration Strategy

- Phase 1 selected **`better-sqlite3` `13.2.0`** after real verification under Node.js `v26.13.0` (`win32 x64`, ABI `147`), returning SQLite `3.54.1`. Built-in **`node:sqlite`** (SQLite `3.54.0`) was verified as a fallback.
- Phase 3 implemented the foundational SQLite architecture (see [DATABASE_DESIGN.md](DATABASE_DESIGN.md)):
  - Central `DatabaseManager` managing one connection per process (`foreign_keys = ON`, `journal_mode = WAL`, `synchronous = NORMAL`, `busy_timeout = 5000`, `SAVEPOINT`-safe `transaction()`).
  - Forward-only checksummed migration runner (`backend/src/database/migrator.ts`) executing `database/migrations/001_initial_schema.sql` (8 foundational tables + `schema_migrations`).
  - Idempotent canonical 9-map seeder (`backend/src/database/seeder.ts`) with zero fictional domain records.
  - Typed repositories (`backend/src/database/repositories.ts`) validated by shared Zod 4 schemas (`shared/src/schemas/entities.ts`).
  - Runtime database path resolves to `storage/data/bgmi_analyst_hq.sqlite` (gitignored, never in `frontend/public`).
- To switch drivers later, implement `DatabaseProvider` / `DatabaseConnection` for the target driver and swap the instantiation inside `backend/src/database/index.ts`. No route, service, or repository changes are required.
