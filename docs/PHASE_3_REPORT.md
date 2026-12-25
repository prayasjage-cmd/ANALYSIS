# Phase 3 Report — Database Architecture

Date: 2026-12-25
Workspace: `C:\project\ANALYSIS`
Baseline Commit: `6bb53086151ee0a7f76deb5a7ad723a1e07d1602` (`feat(phase-2): integrate Stitch frontend design`)

## 1. Architecture Summary

Phase 3 established the local-first SQLite database architecture behind the existing driver-independent `DatabaseProvider` / `DatabaseConnection` abstraction (`better-sqlite3` `13.2.0`, SQLite `3.54.1` on Node.js `v26.13.0`). No domain CRUD APIs, scoring engines, or Phase 2 UI redesigns were introduced.

## 2. Schema & Foundational Tables (`database/migrations/001_initial_schema.sql`)

| Table | Purpose | Key Constraints & Indexes |
|---|---|---|
| `maps` | Canonical 9-map catalog | PK `id`, UNIQUE `slug`, `display_name` non-empty, `sort_order > 0`, `is_custom IN (0, 1)` |
| `tournaments` | Esports events & splits | PK `id`, non-empty `name` (not globally unique), ISO dates, `end_date >= start_date`, controlled `status`, index `(status, start_date, end_date)` |
| `teams` | Persistent team organizations | PK `id`, non-empty `name`, local-only `logo_path`, soft lifecycle `is_active`, index `(name)` |
| `players` | Independent player profiles | PK `id`, non-empty `ign`, controlled optional `role`, index `(ign)` |
| `team_memberships` | Historical roster stints | FKs `team_id`, `player_id` (`ON DELETE RESTRICT`), `membership_type IN ('roster','substitute','stand_in')`, `left_at >= joined_at`, `ign_snapshot`, `UNIQUE(team_id, player_id, joined_at)`, partial unique index for active pairs (`WHERE left_at IS NULL`) |
| `matches` | Individual tournament matches | FKs `tournament_id`, `map_id` (`ON DELETE RESTRICT`), `match_number > 0`, `UNIQUE(tournament_id, match_number)`, controlled `status`, optional `scheduled_time` & `notes` |
| `match_participants` | Match-time team entries | FKs `match_id`, `team_id` (`ON DELETE RESTRICT`), `UNIQUE(match_id, team_id)`, `team_name_snapshot`, `team_short_name_snapshot` |
| `match_results` | Team-level placement & scoring | Composite FK `(match_id, team_id) → match_participants`, `UNIQUE(match_id, team_id)`, all stat/point cols nullable (no auto-zero), nonnegative checks, `total_points = placement_points + kill_points + bonus_points` consistency check |
| `schema_migrations` | Migration runner history | PK `version`, UNIQUE `filename`, SHA-256 `checksum`, `applied_at` |

## 3. Historical Data Integrity

- **Player transfers:** Closing an old `team_memberships` row with `left_at` and inserting a new row preserves full roster history.
- **Snapshots:** `team_memberships.ign_snapshot` and `match_participants.team_name_snapshot` / `team_short_name_snapshot` insulate historical records from later profile edits.
- **Restrictive deletes:** Every core foreign key uses `ON DELETE RESTRICT` so referenced records cannot be accidentally cascaded away.

## 4. SQLite Configuration

Applied centrally on every connection inside `backend/src/database/betterSqlite3Provider.ts`:
- `PRAGMA foreign_keys = ON`
- `PRAGMA journal_mode = WAL`
- `PRAGMA synchronous = NORMAL`
- `PRAGMA busy_timeout = 5000`
- Native `transaction()` with automatic `SAVEPOINT` nesting

## 5. Migrations, Seeding & Repositories

- **Migrator (`backend/src/database/migrator.ts`):** Ordered forward-only `.sql` migrations, LF-normalized SHA-256 checksums, `MigrationChecksumError` on tampering, atomic per-migration transactions.
- **Seeder (`backend/src/database/seeder.ts`):** Idempotently seeds only the 9 canonical maps from `@bgmi/shared`. Zero fictional tournaments, teams, players, or match records are inserted.
- **Path Resolution (`backend/src/database/paths.ts`):** Resolves repo root reliably whether run via `tsx`, `vitest`, or compiled `dist/`.
- **Repositories (`backend/src/database/repositories.ts`):** `MapRepository`, `TournamentRepository`, `TeamRepository`, `PlayerRepository`, `TeamMembershipRepository`, `MatchRepository` (incl. atomic `createWithParticipants`), `MatchParticipantRepository`, `MatchResultRepository`.
- **Database Manager (`backend/src/database/databaseManager.ts`):** Single centralized connection per process, initialized on startup in `backend/src/server.ts` and closed gracefully on `SIGINT`/`SIGTERM`.
- **Shared Validation (`shared/src/schemas/entities.ts`):** Zod 4 schemas for all 8 foundational entities with date, range, enum, nullability, local-asset, and total-points consistency checks.

## 6. Verification Results

| Check | Result |
|---|---|
| `npm run typecheck` | Pass (`@bgmi/shared`, `@bgmi/backend`, `@bgmi/frontend`) |
| `npm run lint` | Pass (0 errors, 0 warnings) |
| `npm test` | Pass — Backend: **20/20** (`database.test.ts` 11/11, `app.test.ts` 9/9), Frontend: **6/6** (**26/26 total**) |
| `npm run build` | Pass (`@bgmi/shared`, `@bgmi/backend`, `@bgmi/frontend` built cleanly) |
| Live server DB init + API regression | Pass — initialized temp SQLite DB (`migrations=1, maps=9`); `/api/health`, `/api/system/info`, `/api/maps/catalog` returned HTTP `200` |
| External CDN / runtime DB check | Clean — no external CDNs added; no runtime `.sqlite` files in repo |

## 7. Documentation Created & Updated

- Created: [docs/DATABASE_DESIGN.md](DATABASE_DESIGN.md) (with Mermaid ER diagram)
- Created: `docs/PHASE_3_REPORT.md`
- Updated: [docs/ARCHITECTURE.md](ARCHITECTURE.md), [README.md](../README.md)

## 8. Known Limitations

- Domain CRUD HTTP endpoints (tournaments, teams, players, matches, results) are intentionally deferred to later phases.
- Configurable scoring rules, player match stats, tactical map assets/markers, reports/exports, and SQLite backup/restore workflows are deferred to future migrations (`002_*.sql+`).
- Frontend screens continue displaying clearly labelled Phase 2 illustrative sample data alongside live Phase 1/3 system status metadata.
