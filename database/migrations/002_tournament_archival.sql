-- BGMI Analyst HQ — Migration 002: Tournament Archival & Calendar Date Integrity
-- Forward-only migration extending `tournaments` without altering 001_initial_schema.sql.

ALTER TABLE tournaments
  ADD COLUMN archived_at TEXT CHECK (archived_at IS NULL OR length(trim(archived_at)) > 0);

CREATE INDEX idx_tournaments_archived_at
  ON tournaments (archived_at);

-- Enforce real calendar dates (rejects values like 2026-02-30, 2026-13-01, 2026-15-40)
-- because SQLite's date() normalizes overflowing dates instead of returning them unchanged.
CREATE TRIGGER trg_tournaments_validate_dates_insert
BEFORE INSERT ON tournaments
BEGIN
  SELECT CASE
    WHEN NEW.start_date IS NOT NULL AND date(NEW.start_date) IS NOT NEW.start_date
      THEN RAISE(ABORT, 'Invalid start_date calendar date')
    WHEN NEW.end_date IS NOT NULL AND date(NEW.end_date) IS NOT NEW.end_date
      THEN RAISE(ABORT, 'Invalid end_date calendar date')
  END;
END;

CREATE TRIGGER trg_tournaments_validate_dates_update
BEFORE UPDATE OF start_date, end_date ON tournaments
BEGIN
  SELECT CASE
    WHEN NEW.start_date IS NOT NULL AND date(NEW.start_date) IS NOT NEW.start_date
      THEN RAISE(ABORT, 'Invalid start_date calendar date')
    WHEN NEW.end_date IS NOT NULL AND date(NEW.end_date) IS NOT NEW.end_date
      THEN RAISE(ABORT, 'Invalid end_date calendar date')
  END;
END;
