import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import {
  apiErrorResponseSchema,
  createTournamentInputSchema,
  isoDateSchema,
  tournamentListResponseSchema,
  tournamentRecordSchema,
} from '@bgmi/shared';
import { createApp } from './app.js';
import { parseConfig } from './config/env.js';
import { BetterSqlite3Provider } from './database/betterSqlite3Provider.js';
import { DatabaseManager } from './database/databaseManager.js';

describe('Phase 4 — Tournament Management (Validation, Repository, API)', () => {
  let tempDir: string;
  let dbPath: string;
  let provider: BetterSqlite3Provider;
  let manager: DatabaseManager | null;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'bgmi-phase4-trn-'));
    dbPath = join(tempDir, 'tournaments.sqlite');
    provider = new BetterSqlite3Provider();
    manager = new DatabaseManager(provider, dbPath);
    manager.initialize();
  });

  afterEach(() => {
    manager?.close();
    rmSync(tempDir, { recursive: true, force: true });
  });

  function makeApp() {
    const config = parseConfig({
      NODE_ENV: 'test',
      APP_NAME: 'BGMI Analyst HQ',
      HOST: '127.0.0.1',
      PORT: '3001',
      DATABASE_PATH: dbPath,
    });
    return createApp({
      config,
      database: {
        driver: provider.driver,
        experimental: provider.experimental,
        open: (p) => provider.open(p),
        getStatus: () => manager!.getStatus(),
      },
      tournaments: manager!.getRepositories().tournaments,
    });
  }

  describe('Calendar date & schema validation', () => {
    it.each(['2026-15-40', '2026-02-30', '2026-00-10', '2026-13-01'])(
      'rejects invalid calendar date "%s" at both Zod and SQLite layers',
      (badDate) => {
        expect(isoDateSchema.safeParse(badDate).success).toBe(false);
        expect(
          createTournamentInputSchema.safeParse({ name: 'Bad Date Event', startDate: badDate })
            .success,
        ).toBe(false);

        const conn = manager!.getConnection();
        expect(() =>
          conn.run(
            `INSERT INTO tournaments (id, name, start_date, status, created_at, updated_at)
             VALUES (?, 'Bad SQL Date', ?, 'upcoming', '2026-12-25T00:00:00.000Z', '2026-12-25T00:00:00.000Z')`,
            [`bad-${badDate}`, badDate],
          ),
        ).toThrow(/Invalid start_date calendar date/i);
      },
    );

    it('accepts valid calendar dates including leap day, rejects empty names and reversed ranges', () => {
      expect(isoDateSchema.safeParse('2024-02-29').success).toBe(true);
      expect(isoDateSchema.safeParse('2026-12-25').success).toBe(true);
      expect(createTournamentInputSchema.safeParse({ name: '' }).success).toBe(false);
      expect(createTournamentInputSchema.safeParse({ name: '   ' }).success).toBe(false);
      expect(
        createTournamentInputSchema.safeParse({
          name: 'Reversed',
          startDate: '2026-12-20',
          endDate: '2026-12-10',
        }).success,
      ).toBe(false);
      expect(
        createTournamentInputSchema.safeParse({ name: 'Invalid Status', status: 'bogus' }).success,
      ).toBe(false);
    });
  });

  describe('Repository persistence, filtering, sorting & archival', () => {
    it('supports duplicate names, search, filter, sort, update, archive, and survives reopen', () => {
      const repos = manager!.getRepositories();

      const t1 = repos.tournaments.create({
        name: 'National Open',
        organizer: 'Org Alpha',
        region: 'India',
        startDate: '2026-01-10',
        endDate: '2026-01-20',
        status: 'completed',
      });
      const t2 = repos.tournaments.create({
        name: 'National Open',
        organizer: 'Org Beta',
        region: 'South Asia',
        startDate: '2026-06-01',
        endDate: '2026-06-15',
        status: 'active',
      });
      const t3 = repos.tournaments.create({
        name: 'Winter Invitational',
        organizer: 'Org Alpha',
        region: 'India',
        startDate: '2026-12-01',
        endDate: '2026-12-12',
        status: 'upcoming',
      });

      expect(t1.id).not.toBe(t2.id);

      // Search + status + region + sort
      const searched = repos.tournaments.listFiltered({ search: 'National' });
      expect(searched.items).toHaveLength(2);

      const byRegion = repos.tournaments.listFiltered({ region: 'India', sortBy: 'startDate', sortOrder: 'asc' });
      expect(byRegion.items.map((i) => i.id)).toEqual([t1.id, t3.id]);

      const updated = repos.tournaments.update(t3.id, {
        name: 'Winter Invitational 2026',
        organizer: 'Org Alpha',
        region: 'India',
        format: 'LAN Finals',
        startDate: '2026-12-02',
        endDate: '2026-12-15',
        status: 'active',
        description: 'Updated description',
      });
      expect(updated?.name).toBe('Winter Invitational 2026');
      expect(updated?.status).toBe('active');

      // Status update
      const cancelled = repos.tournaments.updateStatus(t1.id, 'cancelled');
      expect(cancelled?.status).toBe('cancelled');

      // Archive (idempotent)
      const arch1 = repos.tournaments.archive(t1.id);
      const arch2 = repos.tournaments.archive(t1.id);
      expect(arch1?.archivedAt).not.toBeNull();
      expect(arch2?.archivedAt).toBe(arch1?.archivedAt);

      // Excluded from default list, included when requested
      expect(repos.tournaments.listFiltered().items.map((i) => i.id)).not.toContain(t1.id);
      expect(repos.tournaments.listFiltered({ includeArchived: true }).items.map((i) => i.id)).toContain(
        t1.id,
      );

      // Close and reopen SQLite connection to confirm real disk persistence
      manager!.close();
      manager = new DatabaseManager(provider, dbPath);
      manager.initialize();
      const reopened = manager.getRepositories().tournaments.findById(t3.id);
      expect(reopened?.name).toBe('Winter Invitational 2026');
      expect(reopened?.format).toBe('LAN Finals');
      const archivedAfterReopen = manager.getRepositories().tournaments.findById(t1.id);
      expect(archivedAfterReopen?.archivedAt).not.toBeNull();
    });
  });

  describe('HTTP API integration (/api/tournaments)', () => {
    it('completes full lifecycle via REST endpoints and rejects invalid inputs', async () => {
      const app = makeApp();

      // Empty initial DB
      const emptyRes = await request(app).get('/api/tournaments');
      expect(emptyRes.status).toBe(200);
      expect(tournamentListResponseSchema.parse(emptyRes.body).items).toEqual([]);

      // Invalid create
      const badCreate = await request(app)
        .post('/api/tournaments')
        .send({ name: '   ', startDate: '2026-02-30' });
      expect(badCreate.status).toBe(400);
      expect(apiErrorResponseSchema.safeParse(badCreate.body).success).toBe(true);

      // Valid create
      const createRes = await request(app).post('/api/tournaments').send({
        name: 'Spring Scrim Cup',
        organizer: 'Local League',
        region: 'India',
        startDate: '2026-04-01',
        endDate: '2026-04-10',
        status: 'upcoming',
      });
      expect(createRes.status).toBe(201);
      const created = tournamentRecordSchema.parse(createRes.body);
      expect(created.name).toBe('Spring Scrim Cup');

      // Details
      const getRes = await request(app).get(`/api/tournaments/${created.id}`);
      expect(getRes.status).toBe(200);
      expect(tournamentRecordSchema.parse(getRes.body).id).toBe(created.id);

      // Malformed ID & missing ID
      const badIdRes = await request(app).get('/api/tournaments/bad$id!');
      expect(badIdRes.status).toBe(400);
      const missingRes = await request(app).get('/api/tournaments/does-not-exist-123');
      expect(missingRes.status).toBe(404);

      // Full PUT update
      const putRes = await request(app).put(`/api/tournaments/${created.id}`).send({
        name: 'Spring Scrim Cup Finals',
        organizer: 'Local League',
        region: 'India',
        format: 'Squad TPP',
        startDate: '2026-04-01',
        endDate: '2026-04-12',
        status: 'upcoming',
        description: 'Finals bracket',
      });
      expect(putRes.status).toBe(200);
      expect(tournamentRecordSchema.parse(putRes.body).name).toBe('Spring Scrim Cup Finals');

      // Status PATCH
      const badStatusRes = await request(app)
        .patch(`/api/tournaments/${created.id}/status`)
        .send({ status: 'not-valid' });
      expect(badStatusRes.status).toBe(400);

      const statusRes = await request(app)
        .patch(`/api/tournaments/${created.id}/status`)
        .send({ status: 'active' });
      expect(statusRes.status).toBe(200);
      expect(tournamentRecordSchema.parse(statusRes.body).status).toBe('active');

      // Archive PATCH
      const archRes = await request(app).patch(`/api/tournaments/${created.id}/archive`);
      expect(archRes.status).toBe(200);
      expect(tournamentRecordSchema.parse(archRes.body).archivedAt).not.toBeNull();

      // Hidden from default list, visible with includeArchived=true
      const defaultList = await request(app).get('/api/tournaments');
      expect(tournamentListResponseSchema.parse(defaultList.body).items).toHaveLength(0);
      const archivedList = await request(app).get('/api/tournaments?includeArchived=true');
      expect(tournamentListResponseSchema.parse(archivedList.body).items).toHaveLength(1);

      // Destructive DELETE not exposed
      const deleteRes = await request(app).delete(`/api/tournaments/${created.id}`);
      expect(deleteRes.status).toBe(404);
    });
  });
});
