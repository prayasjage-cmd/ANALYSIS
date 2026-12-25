-- BGMI Analyst HQ — Migration 001: Foundational Schema
-- Forward-only SQLite schema supporting historical integrity, honest nullability,
-- and defensive database-level constraints.

CREATE TABLE maps (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL CHECK (length(trim(display_name)) > 0),
  sort_order INTEGER NOT NULL CHECK (sort_order > 0),
  is_custom INTEGER NOT NULL DEFAULT 0 CHECK (is_custom IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE tournaments (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  organizer TEXT CHECK (organizer IS NULL OR length(trim(organizer)) > 0),
  region TEXT CHECK (region IS NULL OR length(trim(region)) > 0),
  format TEXT CHECK (format IS NULL OR length(trim(format)) > 0),
  start_date TEXT CHECK (
    start_date IS NULL OR start_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'
  ),
  end_date TEXT CHECK (
    end_date IS NULL OR end_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'
  ),
  status TEXT NOT NULL DEFAULT 'upcoming' CHECK (
    status IN ('upcoming', 'active', 'completed', 'cancelled')
  ),
  description TEXT CHECK (description IS NULL OR length(trim(description)) > 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);

CREATE INDEX idx_tournaments_status_dates
  ON tournaments (status, start_date, end_date);

CREATE TABLE teams (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  short_name TEXT CHECK (short_name IS NULL OR length(trim(short_name)) > 0),
  region TEXT CHECK (region IS NULL OR length(trim(region)) > 0),
  logo_path TEXT CHECK (
    logo_path IS NULL OR (
      length(trim(logo_path)) > 0
      AND logo_path NOT LIKE 'http://%'
      AND logo_path NOT LIKE 'https://%'
    )
  ),
  description TEXT CHECK (description IS NULL OR length(trim(description)) > 0),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX idx_teams_name
  ON teams (name);

CREATE TABLE players (
  id TEXT PRIMARY KEY,
  ign TEXT NOT NULL CHECK (length(trim(ign)) > 0),
  real_name TEXT CHECK (real_name IS NULL OR length(trim(real_name)) > 0),
  region TEXT CHECK (region IS NULL OR length(trim(region)) > 0),
  role TEXT CHECK (
    role IS NULL OR role IN (
      'igl', 'assaulter', 'entry', 'support', 'sniper', 'flex', 'substitute', 'coach', 'other'
    )
  ),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX idx_players_ign
  ON players (ign);

CREATE TABLE team_memberships (
  id TEXT PRIMARY KEY,
  team_id TEXT NOT NULL REFERENCES teams (id) ON DELETE RESTRICT,
  player_id TEXT NOT NULL REFERENCES players (id) ON DELETE RESTRICT,
  role TEXT CHECK (
    role IS NULL OR role IN (
      'igl', 'assaulter', 'entry', 'support', 'sniper', 'flex', 'substitute', 'coach', 'other'
    )
  ),
  membership_type TEXT NOT NULL DEFAULT 'roster' CHECK (
    membership_type IN ('roster', 'substitute', 'stand_in')
  ),
  joined_at TEXT NOT NULL CHECK (
    joined_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'
  ),
  left_at TEXT CHECK (
    left_at IS NULL OR (
      left_at GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'
      AND left_at >= joined_at
    )
  ),
  ign_snapshot TEXT NOT NULL CHECK (length(trim(ign_snapshot)) > 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (team_id, player_id, joined_at)
);

CREATE UNIQUE INDEX idx_team_memberships_active_pair
  ON team_memberships (team_id, player_id)
  WHERE left_at IS NULL;

CREATE INDEX idx_team_memberships_team
  ON team_memberships (team_id, joined_at);

CREATE INDEX idx_team_memberships_player
  ON team_memberships (player_id, joined_at);

CREATE TABLE matches (
  id TEXT PRIMARY KEY,
  tournament_id TEXT NOT NULL REFERENCES tournaments (id) ON DELETE RESTRICT,
  match_number INTEGER NOT NULL CHECK (match_number > 0),
  map_id TEXT NOT NULL REFERENCES maps (id) ON DELETE RESTRICT,
  match_date TEXT NOT NULL CHECK (
    match_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'
  ),
  scheduled_time TEXT CHECK (scheduled_time IS NULL OR length(trim(scheduled_time)) > 0),
  status TEXT NOT NULL DEFAULT 'planned' CHECK (
    status IN ('planned', 'in_progress', 'completed', 'cancelled')
  ),
  notes TEXT CHECK (notes IS NULL OR length(trim(notes)) > 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (tournament_id, match_number)
);

CREATE INDEX idx_matches_tournament_date
  ON matches (tournament_id, match_date);

CREATE INDEX idx_matches_map
  ON matches (map_id);

CREATE TABLE match_participants (
  id TEXT PRIMARY KEY,
  match_id TEXT NOT NULL REFERENCES matches (id) ON DELETE RESTRICT,
  team_id TEXT NOT NULL REFERENCES teams (id) ON DELETE RESTRICT,
  team_name_snapshot TEXT NOT NULL CHECK (length(trim(team_name_snapshot)) > 0),
  team_short_name_snapshot TEXT CHECK (
    team_short_name_snapshot IS NULL OR length(trim(team_short_name_snapshot)) > 0
  ),
  created_at TEXT NOT NULL,
  UNIQUE (match_id, team_id)
);

CREATE INDEX idx_match_participants_match
  ON match_participants (match_id);

CREATE INDEX idx_match_participants_team
  ON match_participants (team_id);

CREATE TABLE match_results (
  id TEXT PRIMARY KEY,
  match_id TEXT NOT NULL REFERENCES matches (id) ON DELETE RESTRICT,
  team_id TEXT NOT NULL REFERENCES teams (id) ON DELETE RESTRICT,
  placement INTEGER CHECK (placement IS NULL OR placement >= 1),
  kills INTEGER CHECK (kills IS NULL OR kills >= 0),
  placement_points REAL CHECK (placement_points IS NULL OR placement_points >= 0),
  kill_points REAL CHECK (kill_points IS NULL OR kill_points >= 0),
  bonus_points REAL CHECK (bonus_points IS NULL OR bonus_points >= 0),
  total_points REAL CHECK (total_points IS NULL OR total_points >= 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (match_id, team_id),
  FOREIGN KEY (match_id, team_id)
    REFERENCES match_participants (match_id, team_id)
    ON DELETE RESTRICT,
  CHECK (
    placement_points IS NULL
    OR kill_points IS NULL
    OR bonus_points IS NULL
    OR total_points IS NULL
    OR abs(total_points - (placement_points + kill_points + bonus_points)) < 0.0001
  )
);

CREATE INDEX idx_match_results_match
  ON match_results (match_id);

CREATE INDEX idx_match_results_team
  ON match_results (team_id);
