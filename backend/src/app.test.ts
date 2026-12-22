import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import request from 'supertest';
import {
  apiErrorResponseSchema,
  healthResponseSchema,
  mapCatalogResponseSchema,
  systemInfoResponseSchema,
} from '@bgmi/shared';
import { createApp } from './app.js';
import { ConfigValidationError, parseConfig } from './config/env.js';
import { BetterSqlite3Provider } from './database/betterSqlite3Provider.js';

function createTestApp() {
  const config = parseConfig({
    NODE_ENV: 'test',
    APP_NAME: 'BGMI Analyst HQ',
    HOST: '127.0.0.1',
    PORT: '3001',
    DATABASE_PATH: ':memory:',
  });
  const database = new BetterSqlite3Provider();
  return createApp({ config, database });
}

describe('Backend API foundation', () => {
  it('GET /api/health returns 200 with valid health payload', async () => {
    const app = createTestApp();
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    const parsed = healthResponseSchema.safeParse(res.body);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.status).toBe('ok');
      expect(parsed.data.appName).toBe('BGMI Analyst HQ');
      expect(parsed.data.environment).toBe('test');
    }
  });

  it('GET /api/system/info returns safe runtime metadata without paths or secrets', async () => {
    const app = createTestApp();
    const res = await request(app).get('/api/system/info');

    expect(res.status).toBe(200);
    const parsed = systemInfoResponseSchema.safeParse(res.body);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.appName).toBe('BGMI Analyst HQ');
      expect(parsed.data.localFirstMode).toBe(true);
      expect(parsed.data.nodeVersion).toBe(process.version);
      expect(parsed.data.database.driver).toBe('better-sqlite3');
      expect(parsed.data.database.status).toBe('ready');
    }

    const rawBody = JSON.stringify(res.body);
    expect(rawBody).not.toContain('DATABASE_PATH');
    expect(rawBody).not.toContain('C:\\');
  });

  it('GET /api/maps/catalog returns all nine approved BGMI maps in order', async () => {
    const app = createTestApp();
    const res = await request(app).get('/api/maps/catalog');

    expect(res.status).toBe(200);
    const parsed = mapCatalogResponseSchema.safeParse(res.body);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.total).toBe(9);
      expect(parsed.data.maps.map((m) => m.name)).toEqual([
        'Erangel',
        'Miramar',
        'Sanhok',
        'Vikendi',
        'Nusa',
        'Karakin',
        'Livik',
        'Rondo',
        'Custom',
      ]);
      expect(parsed.data.maps.map((m) => m.id)).toEqual([
        'erangel',
        'miramar',
        'sanhok',
        'vikendi',
        'nusa',
        'karakin',
        'livik',
        'rondo',
        'custom',
      ]);
    }
  });

  it('returns consistent 404 JSON error for unknown routes', async () => {
    const app = createTestApp();
    const res = await request(app).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    const parsed = apiErrorResponseSchema.safeParse(res.body);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.error.code).toBe('NOT_FOUND');
    }
  });
});

describe('Configuration validation', () => {
  it('accepts valid local-only defaults', () => {
    const config = parseConfig({});
    expect(config.HOST).toBe('127.0.0.1');
    expect(config.PORT).toBe(3001);
    expect(config.NODE_ENV).toBe('development');
  });

  it('rejects non-loopback host bindings', () => {
    expect(() => parseConfig({ HOST: '0.0.0.0' })).toThrow(ConfigValidationError);
  });

  it('rejects invalid port numbers', () => {
    expect(() => parseConfig({ PORT: '70000' })).toThrow(ConfigValidationError);
    expect(() => parseConfig({ PORT: 'not-a-number' })).toThrow(ConfigValidationError);
  });

  it('rejects invalid NODE_ENV values', () => {
    expect(() => parseConfig({ NODE_ENV: 'staging' })).toThrow(ConfigValidationError);
  });
});

describe('SQLite provider (better-sqlite3)', () => {
  it('creates a temp DB, creates table, inserts, reads, verifies, and cleans up', () => {
    const dir = mkdtempSync(join(tmpdir(), 'bgmi-backend-test-'));
    const dbPath = join(dir, 'test.sqlite');
    const provider = new BetterSqlite3Provider();
    const conn = provider.open(dbPath);

    try {
      conn.exec(`
        CREATE TABLE probe_items (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL
        );
      `);
      const inserted = conn.run('INSERT INTO probe_items (name) VALUES (?)', ['erangel-test']);
      expect(inserted.changes).toBe(1);

      const row = conn.get<{ id: number; name: string }>(
        'SELECT id, name FROM probe_items WHERE id = ?',
        [inserted.lastInsertRowid],
      );
      expect(row?.name).toBe('erangel-test');
    } finally {
      conn.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
