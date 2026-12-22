import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

function withTempDir(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'bgmi-sqlite-probe-'));
  try {
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function probeBetterSqlite3() {
  const result = {
    driver: 'better-sqlite3',
    available: false,
    passed: false,
    sqliteVersion: null,
    error: null,
  };

  try {
    const mod = await import('better-sqlite3');
    const Database = mod.default;
    result.available = true;

    withTempDir((dir) => {
      const dbPath = join(dir, 'probe-better-sqlite3.sqlite');
      const db = new Database(dbPath);
      try {
        db.pragma('journal_mode = WAL');
        const versionRow = db.prepare('SELECT sqlite_version() AS version').get();
        result.sqliteVersion = versionRow?.version ?? null;

        db.exec(`
          CREATE TABLE IF NOT EXISTS probe_records (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            label TEXT NOT NULL,
            created_at TEXT NOT NULL
          );
        `);

        const now = new Date().toISOString();
        const insert = db.prepare('INSERT INTO probe_records (label, created_at) VALUES (?, ?)');
        const info = insert.run('bgmi-analyst-hq-probe', now);

        const row = db
          .prepare('SELECT id, label, created_at FROM probe_records WHERE id = ?')
          .get(info.lastInsertRowid);

        assert.equal(row?.label, 'bgmi-analyst-hq-probe');
        assert.equal(row?.created_at, now);
        result.passed = true;
      } finally {
        db.close();
      }
    });
  } catch (err) {
    result.error = err instanceof Error ? err.stack ?? err.message : String(err);
  }

  return result;
}

async function probeNodeSqlite() {
  const result = {
    driver: 'node:sqlite',
    available: false,
    passed: false,
    sqliteVersion: null,
    error: null,
  };

  try {
    const { DatabaseSync } = await import('node:sqlite');
    result.available = true;

    withTempDir((dir) => {
      const dbPath = join(dir, 'probe-node-sqlite.sqlite');
      const db = new DatabaseSync(dbPath);
      try {
        db.exec('PRAGMA journal_mode = WAL;');
        const versionRow = db.prepare('SELECT sqlite_version() AS version').get();
        result.sqliteVersion = versionRow?.version ?? null;

        db.exec(`
          CREATE TABLE IF NOT EXISTS probe_records (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            label TEXT NOT NULL,
            created_at TEXT NOT NULL
          );
        `);

        const now = new Date().toISOString();
        const insert = db.prepare('INSERT INTO probe_records (label, created_at) VALUES (?, ?)');
        const info = insert.run('bgmi-analyst-hq-probe', now);

        const row = db
          .prepare('SELECT id, label, created_at FROM probe_records WHERE id = ?')
          .get(info.lastInsertRowid);

        assert.equal(row?.label, 'bgmi-analyst-hq-probe');
        assert.equal(row?.created_at, now);
        result.passed = true;
      } finally {
        db.close();
      }
    });
  } catch (err) {
    result.error = err instanceof Error ? err.stack ?? err.message : String(err);
  }

  return result;
}

console.log(
  JSON.stringify(
    {
      nodeVersion: process.version,
      platform: process.platform,
      arch: process.arch,
      nodeModuleVersion: process.versions.modules,
      bundledSqlite: process.versions.sqlite ?? null,
    },
    null,
    2,
  ),
);

const betterResult = await probeBetterSqlite3();
const nodeSqliteResult = await probeNodeSqlite();

console.log(JSON.stringify({ results: [betterResult, nodeSqliteResult] }, null, 2));

if (!betterResult.passed && !nodeSqliteResult.passed) {
  process.exit(1);
}
