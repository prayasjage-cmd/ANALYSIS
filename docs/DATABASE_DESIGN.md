# BGMI Analyst HQ — Database Design (Phase 3)

Date: 2026-12-25
Engine: SQLite via `better-sqlite3` (`3.54.1`) behind driver-independent `DatabaseProvider` / `DatabaseConnection`

---

## 1. Design Principles

1. **Local-first & single-user:** One file-backed SQLite database at `storage/data/bgmi_analyst_hq.sqlite` (gitignored). Never placed inside `frontend/public`.
2. **Historical integrity first:** Transfers, roster changes, team rebrands, and player IGN changes never overwrite historical records. Core foreign keys use `ON DELETE RESTRICT`.
3. **Honest nullability:** Unknown match stats (`placement`, `kills`, scoring breakdown) remain `NULL` — missing values are never coerced to `0`.
4. **Defense in depth:** Business rules are enforced at **both** the Zod validation layer (`@bgmi/shared`) and the SQLite schema layer (`FOREIGN KEY`, `UNIQUE`, `CHECK` constraints).
5. **No premature domain bloat:** Phase 3 creates only the 8 foundational tables plus `schema_migrations`. Tactical map drawing, fight analysis, reports, backups, and scoring-rule engine tables are documented as future extensions.
6. **Zero fictional seed records:** Only the canonical 9-map catalog from `@bgmi/shared` is seeded. Phase 2 demo data stays strictly in `frontend/src/data/demoData.ts`.

---

## 2. Entity-Relationship Diagram

```mermaid
erDiagram
    MAPS ||--o{ MATCHES : hosts
    TOURNAMENTS ||--o{ MATCHES : contains
    TEAMS ||--o{ TEAM_MEMBERSHIPS : employs
    PLAYERS ||--o{ TEAM_MEMBERSHIPS : holds
    MATCHES ||--o{ MATCH_PARTICIPANTS : includes
    TEAMS ||--o{ MATCH_PARTICIPANTS : enters
    MATCH_PARTICIPANTS ||--o| MATCH_RESULTS : records
    MATCHES ||--o{ MATCH_RESULTS : summarizes
    TEAMS ||--o{ MATCH_RESULTS : earns

    MAPS {
        text id PK
        text slug UK
        text display_name
        integer sort_order
        integer is_custom
        text created_at
        text updated_at
    }

    TOURNAMENTS {
        text id PK
        text name
        text organizer
        text region
        text format
        text start_date
        text end_date
        text status
        text description
        text created_at
        text updated_at
    }

    TEAMS {
        text id PK
        text name
        text short_name
        text region
        text logo_path
        text description
        integer is_active
        text created_at
        text updated_at
    }

    PLAYERS {
        text id PK
        text ign
        text real_name
        text region
        text role
        text created_at
        text updated_at
    }

    TEAM_MEMBERSHIPS {
        text id PK
        text team_id FK
        text player_id FK
        text role
        text membership_type
        text joined_at
        text left_at
        text ign_snapshot
        text created_at
        text updated_at
    }

    MATCHES {
        text id PK
        text tournament_id FK
        integer match_number
        text map_id FK
        text match_date
        text scheduled_time
        text status
        text notes
        text created_at
        text updated_at
    }

    MATCH_PARTICIPANTS {
        text id PK
        text match_id FK
        text team_id FK
        text team_name_snapshot
        text team_short_name_snapshot
        text created_at
    }

    MATCH_RESULTS {
        text id PK
        text match_id FK
        text team_id FK
        integer placement
        integer kills
        real placement_points
        real kill_points
        real bonus_points
        real total_points
        text created_at
        text updated_at
    }
```

---

## 3. Foundational Tables

### 3.1 `maps`
Canonical battleground catalog seeded idempotently from `@bgmi/shared`'s `MAP_CATALOG` (`erangel`, `miramar`, `sanhok`, `vikendi`, `nusa`, `karakin`, `livik`, `rondo`, `custom`).
- **PK:** `id` (stable slug, e.g. `'erangel'`)
- **Unique:** `slug`
- **Checks:** non-empty `display_name`, `sort_order > 0`, `is_custom IN (0, 1)`
- **Metadata note:** No fabricated map dimensions or raster asset paths are stored here.

### 3.2 `tournaments`
Competitive splits, scrim blocks, and LAN/online events.
- **PK:** `id` (string identifier)
- **Not globally unique:** `name` (organizers repeat split/qualifier names across seasons)
- **Checks:** non-empty `name`; ISO `YYYY-MM-DD` dates when present; `end_date >= start_date`; `status IN ('upcoming', 'active', 'completed', 'cancelled')`
- **Indexes:** `idx_tournaments_status_dates (status, start_date, end_date)`

### 3.3 `teams`
Persistent esports team organization identities.
- **PK:** `id`
- **Checks:** non-empty `name`; non-empty `short_name` if present; `logo_path` cannot start with `http://` or `https://` (local assets only); `is_active IN (0, 1)`
- **Indexes:** `idx_teams_name (name)`
- **Lifecycle:** Teams are marked `is_active = 0` rather than deleted when inactive so historical records remain intact.

### 3.4 `players`
Independent player identities decoupled from current team membership.
- **PK:** `id`
- **Checks:** non-empty `ign`; `role` restricted to controlled esports roles when non-null (`igl`, `assaulter`, `entry`, `support`, `sniper`, `flex`, `substitute`, `coach`, `other`)
- **Indexes:** `idx_players_ign (ign)`

### 3.5 `team_memberships`
Historical roster stints preserving transfers, substitutes, and stand-ins.
- **PK:** `id`
- **FKs:** `team_id → teams(id) ON DELETE RESTRICT`, `player_id → players(id) ON DELETE RESTRICT`
- **Unique:** `(team_id, player_id, joined_at)`
- **Partial Unique Index:** `idx_team_memberships_active_pair (team_id, player_id) WHERE left_at IS NULL` (prevents duplicate simultaneously open memberships on the same team)
- **Checks:** `membership_type IN ('roster', 'substitute', 'stand_in')`; valid ISO `joined_at`; `left_at IS NULL OR left_at >= joined_at`; non-empty `ign_snapshot`
- **Indexes:** `idx_team_memberships_team (team_id, joined_at)`, `idx_team_memberships_player (player_id, joined_at)`

### 3.6 `matches`
Individual tournament matches.
- **PK:** `id`
- **FKs:** `tournament_id → tournaments(id) ON DELETE RESTRICT`, `map_id → maps(id) ON DELETE RESTRICT`
- **Unique:** `(tournament_id, match_number)`
- **Checks:** `match_number > 0`; ISO `match_date`; `status IN ('planned', 'in_progress', 'completed', 'cancelled')`
- **Optional fields:** `scheduled_time` and `notes` are nullable. No `analysis_date` or map-dimension field is required.
- **Indexes:** `idx_matches_tournament_date (tournament_id, match_date)`, `idx_matches_map (map_id)`

### 3.7 `match_participants`
Teams that entered a specific match, with match-time display snapshots.
- **PK:** `id`
- **FKs:** `match_id → matches(id) ON DELETE RESTRICT`, `team_id → teams(id) ON DELETE RESTRICT`
- **Unique:** `(match_id, team_id)`
- **Checks:** non-empty `team_name_snapshot`
- **Indexes:** `idx_match_participants_match (match_id)`, `idx_match_participants_team (team_id)`

### 3.8 `match_results`
Team-level match placement, eliminations, and scoring breakdown.
- **PK:** `id`
- **FKs:**
  - `match_id → matches(id) ON DELETE RESTRICT`
  - `team_id → teams(id) ON DELETE RESTRICT`
  - Composite `(match_id, team_id) → match_participants(match_id, team_id) ON DELETE RESTRICT` (guarantees a result can only exist for a registered participant)
- **Unique:** `(match_id, team_id)`
- **Nullability:** `placement`, `kills`, `placement_points`, `kill_points`, `bonus_points`, and `total_points` are all nullable until known. Missing values are never replaced with `0`.
- **Checks:** `placement >= 1` when non-null; `kills`, `placement_points`, `kill_points`, `bonus_points`, `total_points >= 0` when non-null; when all 4 point columns are non-null, `abs(total_points - (placement_points + kill_points + bonus_points)) < 0.0001`.
- **Indexes:** `idx_match_results_match (match_id)`, `idx_match_results_team (team_id)`

### 3.9 `schema_migrations` (Runner Metadata)
Managed automatically by the migration runner (`backend/src/database/migrator.ts`):
- `version TEXT PRIMARY KEY` (e.g., `001_initial_schema`)
- `filename TEXT NOT NULL UNIQUE`
- `checksum TEXT NOT NULL` (SHA-256 hex digest of normalized UTF-8 SQL content)
- `applied_at TEXT NOT NULL` (ISO UTC timestamp)

---

## 4. Historical Data Strategy

| Layer | Table(s) | Purpose | On Profile Edit |
|---|---|---|---|
| **Current entity** | `teams`, `players` | Latest organization/player metadata | Updated in place |
| **Historical membership** | `team_memberships` | Roster stints (`joined_at`, `left_at`, `membership_type`, `ign_snapshot`) | Never overwritten on transfer; close old stint with `left_at` and insert new row |
| **Match-time snapshot** | `match_participants` | `team_name_snapshot`, `team_short_name_snapshot` | Unaffected when `teams.name` or `teams.short_name` changes |

All core foreign keys use `ON DELETE RESTRICT`. Destroying a referenced team, player, tournament, match, or map is rejected by SQLite.

---

## 5. Scoring & Partial Results Strategy

- No scoring ruleset is hardcoded in the schema; `match_results` stores explicit numeric breakdown columns (`placement_points`, `kill_points`, `bonus_points`, `total_points`).
- Future phases will add a configurable scoring-rules table so tournaments can use official 10-point, legacy 15-point, or custom rulesets without altering historical `match_results` rows.
- Partial results are represented using SQL `NULL`:
  - **Unplayed / pending:** all result columns `NULL`.
  - **Placement known, kills pending:** `placement` set, `kills` and points `NULL`.
  - **Fully scored:** all breakdown columns populated and constrained to sum to `total_points`.

---

## 6. SQLite Configuration & Storage

Applied on every connection inside `BetterSqlite3Connection`:
- `PRAGMA foreign_keys = ON`
- `PRAGMA journal_mode = WAL` (file-backed DBs; `:memory:` uses `memory`)
- `PRAGMA synchronous = NORMAL` (safe, fast pairing with WAL on local workstation)
- `PRAGMA busy_timeout = 5000` (5-second lock wait)

Runtime storage:
- Default path: `storage/data/bgmi_analyst_hq.sqlite` (resolved from repo root, gitignored along with `-wal`, `-shm`, `-journal`).
- Never stored inside `frontend/public`.
- Managed centrally by `DatabaseManager` (`backend/src/database/databaseManager.ts`) — one open connection per process, closed cleanly on `SIGINT`/`SIGTERM`.

---

## 7. Migration & Seeding Lifecycle

### Migrations (`database/migrations/*.sql`)
1. Named `NNN_description.sql` (e.g., `001_initial_schema.sql`), sorted lexicographically.
2. Each file's SHA-256 checksum (LF-normalized so Windows CRLF checkouts match Linux/macOS) is verified against `schema_migrations`.
3. Modified already-applied migrations immediately throw `MigrationChecksumError`.
4. Pending migrations execute inside individual transactions — failures roll back completely with zero partial schema state.
5. Forward-only: never edit an already-applied migration.

### Seeding (`backend/src/database/seeder.ts`)
- Seeds only the 9 canonical maps from `@bgmi/shared`'s `MAP_CATALOG` using `INSERT ... ON CONFLICT(id) DO UPDATE`.
- Strictly idempotent (zero duplicates on repeated runs).
- Never inserts fictional tournaments, teams, players, or match results.

---

## 8. Transaction Strategy

`DatabaseConnection.transaction<T>(fn: () => T): T` wraps multi-table operations atomically using `better-sqlite3` transactions (which emit `SAVEPOINT`s automatically for nested calls). Any thrown error rolls back all writes inside that scope.

---

## 9. Backup Compatibility Considerations

Because the database runs in WAL mode:
- Consistent online backups should use SQLite's backup API (supported by `better-sqlite3`'s `db.backup()`) or `VACUUM INTO` rather than blindly copying `.sqlite` while `-wal` contains uncheckpointed pages.
- Full backup/restore UI and verification are planned for a later phase.

---

## 10. Future Schema Extensions (Out of Scope for Phase 3)

Later phases will add new forward-only migrations (`002_*.sql`, etc.) for:
- `scoring_rules` & tournament scoring rule assignments
- `player_match_stats` (per-player kills, knocks, damage, survival time per match)
- `map_assets` (local raster uploads under `storage/maps/`, dimensions metadata)
- `tactical_markers`, `tactical_routes`, `zone_circles`
- `timeline_events` & `fight_engagements`
- `reports` & `report_exports` (tracking files under `exports/`)
- `app_settings` & `backup_history`
