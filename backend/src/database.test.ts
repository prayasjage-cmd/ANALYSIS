import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ZodError } from 'zod';
import { MAP_CATALOG } from '@bgmi/shared';
import { BetterSqlite3Provider, SQLITE_BUSY_TIMEOUT_MS } from './database/betterSqlite3Provider.js';
import { DatabaseManager } from './database/databaseManager.js';
import {
  getAppliedMigrations,
  MigrationChecksumError,
  MigrationError,
  runMigrations,
} from './database/migrator.js';
import { resolveMigrationsDir } from './database/paths.js';
import { seedCanonicalMaps } from './database/seeder.js';

describe('Phase 3 — SQLite Database Architecture', () => {
  let tempDir: string;
  let dbPath: string;
  let provider: BetterSqlite3Provider;
  let manager: DatabaseManager | null;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'bgmi-phase3-db-'));
    dbPath = join(tempDir, 'test.sqlite');
    provider = new BetterSqlite3Provider();
    manager = null;
  });

  afterEach(() => {
    manager?.close();
    rmSync(tempDir, { recursive: true, force: true });
  });

  describe('Connection & PRAGMA configuration', () => {
    it('opens file-backed DB with foreign keys, WAL mode, NORMAL sync, and busy timeout', () => {
      const conn = provider.open(dbPath);
      try {
        expect(conn.pragma<number>('foreign_keys')).toBe(1);
        expect(conn.pragma<string>('journal_mode')).toBe('wal');
        expect(conn.pragma<number>('synchronous')).toBe(1);
        expect(conn.pragma<number>('busy_timeout')).toBe(SQLITE_BUSY_TIMEOUT_MS);
      } finally {
        conn.close();
      }
    });

    it('closes cleanly through DatabaseManager', () => {
      manager = new DatabaseManager(provider, dbPath);
      const init = manager.initialize();
      expect(init.status.status).toBe('ready');
      expect(init.status.driver).toBe('better-sqlite3');
      manager.close();
      expect(() => manager!.getConnection()).toThrow(/not been initialized/i);
      manager = null;
    });
  });

  describe('Migrations', () => {
    it('applies initial migration, records history, and safely skips on re-run', () => {
      const conn = provider.open(dbPath);
      try {
        const first = runMigrations(conn);
        expect(first.applied).toEqual(['001_initial_schema', '002_tournament_archival']);
        expect(first.skipped).toEqual([]);
        expect(first.totalApplied).toBe(2);

        const history = getAppliedMigrations(conn);
        expect(history).toHaveLength(2);
        expect(history[0]?.version).toBe('001_initial_schema');
        expect(history[1]?.version).toBe('002_tournament_archival');
        expect(history[0]?.checksum).toMatch(/^[a-f0-9]{64}$/);

        const second = runMigrations(conn);
        expect(second.applied).toEqual([]);
        expect(second.skipped).toEqual(['001_initial_schema', '002_tournament_archival']);
        expect(second.totalApplied).toBe(2);
      } finally {
        conn.close();
      }
    });

    it('detects modified already-applied migrations via SHA-256 checksum', () => {
      const migDir = join(tempDir, 'migrations');
      cpSync(resolveMigrationsDir(), migDir, { recursive: true });
      const conn = provider.open(dbPath);
      try {
        runMigrations(conn, migDir);
        writeFileSync(
          join(migDir, '001_initial_schema.sql'),
          '-- tampered migration comment\nCREATE TABLE ignored (id TEXT);\n',
          'utf8',
        );
        expect(() => runMigrations(conn, migDir)).toThrow(MigrationChecksumError);
      } finally {
        conn.close();
      }
    });

    it('rolls back failed migration atomically without partial tables', () => {
      const migDir = join(tempDir, 'bad-migrations');
      cpSync(resolveMigrationsDir(), migDir, { recursive: true });
      writeFileSync(
        join(migDir, '003_broken.sql'),
        'CREATE TABLE should_rollback (id TEXT PRIMARY KEY);\nINVALID SQL STATEMENT;\n',
        'utf8',
      );

      const conn = provider.open(dbPath);
      try {
        expect(() => runMigrations(conn, migDir)).toThrow(MigrationError);
        const row = conn.get<{ name: string }>(
          "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'should_rollback'",
        );
        expect(row).toBeUndefined();
        expect(getAppliedMigrations(conn).map((m) => m.version)).toEqual([
          '001_initial_schema',
          '002_tournament_archival',
        ]);
      } finally {
        conn.close();
      }
    });

    it('preserves existing data when applying subsequent migrations', () => {
      const migDir = join(tempDir, 'seq-migrations');
      cpSync(resolveMigrationsDir(), migDir, { recursive: true });

      const conn = provider.open(dbPath);
      try {
        runMigrations(conn, migDir);
        seedCanonicalMaps(conn);
        conn.run(
          "INSERT INTO tournaments (id, name, status, created_at, updated_at) VALUES ('t1', 'Test Split', 'upcoming', '2026-12-25T00:00:00.000Z', '2026-12-25T00:00:00.000Z')",
        );

        writeFileSync(
          join(migDir, '003_add_notes_table.sql'),
          'CREATE TABLE test_extension (id TEXT PRIMARY KEY, tournament_id TEXT REFERENCES tournaments(id));\n',
          'utf8',
        );

        const next = runMigrations(conn, migDir);
        expect(next.applied).toEqual(['003_add_notes_table']);
        expect(next.skipped).toEqual(['001_initial_schema', '002_tournament_archival']);

        const tournament = conn.get<{ name: string }>(
          "SELECT name FROM tournaments WHERE id = 't1'",
        );
        expect(tournament?.name).toBe('Test Split');
      } finally {
        conn.close();
      }
    });
  });

  describe('Seeding', () => {
    it('seeds all nine canonical maps idempotently with zero fictional domain records', () => {
      manager = new DatabaseManager(provider, dbPath);
      const init = manager.initialize();
      expect(init.seed.totalMaps).toBe(9);

      const repos = manager.getRepositories();
      const maps = repos.maps.listAll();
      expect(maps.map((m) => m.id)).toEqual(MAP_CATALOG.map((m) => m.id));
      expect(maps.map((m) => m.displayName)).toEqual(MAP_CATALOG.map((m) => m.name));

      const reseed = seedCanonicalMaps(manager.getConnection());
      expect(reseed.mapsSeeded).toBe(0);
      expect(reseed.totalMaps).toBe(9);

      const conn = manager.getConnection();
      expect(conn.get<{ c: number }>('SELECT COUNT(*) AS c FROM tournaments')?.c).toBe(0);
      expect(conn.get<{ c: number }>('SELECT COUNT(*) AS c FROM teams')?.c).toBe(0);
      expect(conn.get<{ c: number }>('SELECT COUNT(*) AS c FROM players')?.c).toBe(0);
      expect(conn.get<{ c: number }>('SELECT COUNT(*) AS c FROM matches')?.c).toBe(0);
    });
  });

  describe('Entity integrity & validation constraints', () => {
    it('enforces tournament date range, match numbers, duplicates, remote logo URLs, and foreign keys', () => {
      manager = new DatabaseManager(provider, dbPath);
      manager.initialize();
      const repos = manager.getRepositories();
      const conn = manager.getConnection();

      // Invalid tournament date range rejected by Zod and DB CHECK
      expect(() =>
        repos.tournaments.create({
          name: 'Bad Dates',
          startDate: '2026-12-20',
          endDate: '2026-12-10',
          status: 'upcoming',
        }),
      ).toThrow(ZodError);

      expect(() =>
        conn.run(
          `INSERT INTO tournaments (id, name, start_date, end_date, status, created_at, updated_at)
           VALUES ('bad', 'Bad', '2026-12-20', '2026-12-10', 'upcoming', '2026-12-25T00:00:00.000Z', '2026-12-25T00:00:00.000Z')`,
        ),
      ).toThrow();

      // Remote URL rejected for team logo
      expect(() =>
        repos.teams.create({
          name: 'Remote Logo Team',
          logoPath: 'https://example.com/logo.png',
          isActive: true,
        }),
      ).toThrow(ZodError);

      const tournamentA = repos.tournaments.create({ name: 'Split A', status: 'active' });
      const tournamentB = repos.tournaments.create({ name: 'Split B', status: 'upcoming' });
      const team = repos.teams.create({ name: 'Alpha Squad', shortName: 'ALP', isActive: true });

      // Invalid match number
      expect(() =>
        repos.matches.create({
          tournamentId: tournamentA.id,
          matchNumber: 0,
          mapId: 'erangel',
          matchDate: '2026-12-25',
          status: 'planned',
        }),
      ).toThrow(ZodError);

      // Invalid FK map
      expect(() =>
        conn.run(
          `INSERT INTO matches (id, tournament_id, match_number, map_id, match_date, status, created_at, updated_at)
           VALUES ('m-bad', ?, 99, 'nonexistent_map', '2026-12-25', 'planned', '2026-12-25T00:00:00.000Z', '2026-12-25T00:00:00.000Z')`,
          [tournamentA.id],
        ),
      ).toThrow();

      const match1 = repos.matches.create({
        tournamentId: tournamentA.id,
        matchNumber: 1,
        mapId: 'rondo',
        matchDate: '2026-12-25',
        status: 'planned',
      });

      // Duplicate match number in same tournament rejected
      expect(() =>
        repos.matches.create({
          tournamentId: tournamentA.id,
          matchNumber: 1,
          mapId: 'erangel',
          matchDate: '2026-12-25',
          status: 'planned',
        }),
      ).toThrow();

      // Same match number in different tournament allowed
      const otherMatch = repos.matches.create({
        tournamentId: tournamentB.id,
        matchNumber: 1,
        mapId: 'erangel',
        matchDate: '2026-12-26',
        status: 'planned',
      });
      expect(otherMatch.matchNumber).toBe(1);

      // Register participant, duplicate rejected
      repos.participants.add({ matchId: match1.id, teamId: team.id });
      expect(() => repos.participants.add({ matchId: match1.id, teamId: team.id })).toThrow();

      // Result without participation rejected by composite FK
      expect(() =>
        repos.results.upsert({
          matchId: otherMatch.id,
          teamId: team.id,
          placement: 1,
          kills: 5,
          placementPoints: 10,
          killPoints: 5,
          bonusPoints: 0,
          totalPoints: 15,
        }),
      ).toThrow();
    });

    it('supports nullable placement/kills, rejects negative values and inconsistent totals', () => {
      manager = new DatabaseManager(provider, dbPath);
      manager.initialize();
      const repos = manager.getRepositories();
      const conn = manager.getConnection();

      const tournament = repos.tournaments.create({ name: 'Scoring Test', status: 'active' });
      const team = repos.teams.create({ name: 'Delta Nine', isActive: true });
      const match = repos.matches.create({
        tournamentId: tournament.id,
        matchNumber: 1,
        mapId: 'erangel',
        matchDate: '2026-12-25',
        status: 'planned',
      });
      repos.participants.add({ matchId: match.id, teamId: team.id });

      // Missing values stay NULL (never coerced to 0)
      const pending = repos.results.upsert({
        matchId: match.id,
        teamId: team.id,
        placement: null,
        kills: null,
        placementPoints: null,
        killPoints: null,
        bonusPoints: null,
        totalPoints: null,
      });
      expect(pending.placement).toBeNull();
      expect(pending.kills).toBeNull();
      expect(pending.totalPoints).toBeNull();

      // Negative values rejected
      expect(() =>
        repos.results.upsert({
          matchId: match.id,
          teamId: team.id,
          placement: 1,
          kills: -2,
          placementPoints: 10,
          killPoints: 0,
          bonusPoints: 0,
          totalPoints: 10,
        }),
      ).toThrow(ZodError);

      // Inconsistent total rejected by Zod and SQLite CHECK
      expect(() =>
        repos.results.upsert({
          matchId: match.id,
          teamId: team.id,
          placement: 1,
          kills: 8,
          placementPoints: 10,
          killPoints: 8,
          bonusPoints: 0,
          totalPoints: 99,
        }),
      ).toThrow(ZodError);

      expect(() =>
        conn.run(
          `UPDATE match_results SET placement_points = 10, kill_points = 5, bonus_points = 0, total_points = 99
           WHERE match_id = ? AND team_id = ?`,
          [match.id, team.id],
        ),
      ).toThrow();

      // Duplicate direct insert rejected
      expect(() =>
        conn.run(
          `INSERT INTO match_results (id, match_id, team_id, created_at, updated_at)
           VALUES ('dup-res', ?, ?, '2026-12-25T00:00:00.000Z', '2026-12-25T00:00:00.000Z')`,
          [match.id, team.id],
        ),
      ).toThrow();

      // Valid scored upsert succeeds
      const scored = repos.results.upsert({
        matchId: match.id,
        teamId: team.id,
        placement: 2,
        kills: 9,
        placementPoints: 6,
        killPoints: 9,
        bonusPoints: 0,
        totalPoints: 15,
      });
      expect(scored.totalPoints).toBe(15);
    });
  });

  describe('Historical integrity & restrictive deletes', () => {
    it('preserves transfers, IGN snapshots, team name snapshots, and blocks destructive deletes', () => {
      manager = new DatabaseManager(provider, dbPath);
      manager.initialize();
      const repos = manager.getRepositories();

      const teamA = repos.teams.create({ name: 'Team Origin', shortName: 'ORG', isActive: true });
      const teamB = repos.teams.create({ name: 'Team Horizon', shortName: 'HRZ', isActive: true });
      const player = repos.players.create({ ign: 'OldHandle', role: 'assaulter' });

      // Join Team A, prevent duplicate active membership on Team A
      const stint1 = repos.memberships.create({
        teamId: teamA.id,
        playerId: player.id,
        membershipType: 'roster',
        joinedAt: '2026-01-10',
      });
      expect(() =>
        repos.memberships.create({
          teamId: teamA.id,
          playerId: player.id,
          membershipType: 'substitute',
          joinedAt: '2026-02-01',
        }),
      ).toThrow();

      // Leave Team A and join Team B
      repos.memberships.closeMembership(stint1.id, '2026-06-30');
      repos.players.updateIgn(player.id, 'NewHandle');
      repos.memberships.create({
        teamId: teamB.id,
        playerId: player.id,
        membershipType: 'stand_in',
        joinedAt: '2026-07-05',
      });

      const history = repos.memberships.listByPlayer(player.id);
      expect(history).toHaveLength(2);
      expect(history[0]?.teamId).toBe(teamA.id);
      expect(history[0]?.leftAt).toBe('2026-06-30');
      expect(history[0]?.ignSnapshot).toBe('OldHandle');
      expect(history[1]?.teamId).toBe(teamB.id);
      expect(history[1]?.membershipType).toBe('stand_in');
      expect(history[1]?.ignSnapshot).toBe('NewHandle');

      // Match participant snapshot stays untouched after team rename
      const tournament = repos.tournaments.create({ name: 'History Cup', status: 'completed' });
      const match = repos.matches.create({
        tournamentId: tournament.id,
        matchNumber: 1,
        mapId: 'miramar',
        matchDate: '2026-05-01',
        status: 'completed',
      });
      repos.participants.add({ matchId: match.id, teamId: teamA.id });
      repos.teams.updateProfile(teamA.id, { name: 'Team Rebranded', shortName: 'RBR' });

      const participants = repos.participants.listByMatch(match.id);
      expect(participants[0]?.teamNameSnapshot).toBe('Team Origin');
      expect(participants[0]?.teamShortNameSnapshot).toBe('ORG');

      // Restrictive deletion prevents destroying historically referenced records
      expect(() => repos.teams.deleteById(teamA.id)).toThrow();
      expect(() => repos.players.deleteById(player.id)).toThrow();
      expect(() => repos.tournaments.deleteById(tournament.id)).toThrow();
    });
  });

  describe('Transactions', () => {
    it('commits multi-table match creation atomically and rolls back completely on failure', () => {
      manager = new DatabaseManager(provider, dbPath);
      manager.initialize();
      const repos = manager.getRepositories();
      const conn = manager.getConnection();

      const tournament = repos.tournaments.create({ name: 'Tx Cup', status: 'active' });
      const t1 = repos.teams.create({ name: 'Squad One', isActive: true });
      const t2 = repos.teams.create({ name: 'Squad Two', isActive: true });

      const ok = repos.matches.createWithParticipants(
        {
          tournamentId: tournament.id,
          matchNumber: 1,
          mapId: 'erangel',
          matchDate: '2026-12-25',
          status: 'planned',
        },
        [t1.id, t2.id],
      );
      expect(ok.participants).toHaveLength(2);

      // Failure on second team rolls back match #2 AND first participant
      expect(() =>
        repos.matches.createWithParticipants(
          {
            tournamentId: tournament.id,
            matchNumber: 2,
            mapId: 'sanhok',
            matchDate: '2026-12-25',
            status: 'planned',
          },
          [t1.id, 'does-not-exist'],
        ),
      ).toThrow();

      expect(conn.get<{ c: number }>('SELECT COUNT(*) AS c FROM matches')?.c).toBe(1);
      expect(conn.get<{ c: number }>('SELECT COUNT(*) AS c FROM match_participants')?.c).toBe(2);

      // Nested savepoint transaction rolls back inner work while keeping outer intact
      conn.transaction(() => {
        repos.teams.create({ id: 'outer-team', name: 'Outer Team', isActive: true });
        expect(() =>
          conn.transaction(() => {
            repos.teams.create({ id: 'inner-team', name: 'Inner Team', isActive: true });
            throw new Error('force inner rollback');
          }),
        ).toThrow('force inner rollback');
      });

      expect(repos.teams.findById('outer-team')).toBeDefined();
      expect(repos.teams.findById('inner-team')).toBeUndefined();
    });
  });
});
