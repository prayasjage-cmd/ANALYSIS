import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { resolveMigrationsDir } from './paths.js';
import type { DatabaseConnection } from './types.js';

export interface MigrationRecord {
  readonly version: string;
  readonly filename: string;
  readonly checksum: string;
  readonly appliedAt: string;
}

export interface MigrationRunSummary {
  readonly applied: readonly string[];
  readonly skipped: readonly string[];
  readonly totalApplied: number;
}

export class MigrationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MigrationError';
  }
}

export class MigrationChecksumError extends MigrationError {
  public readonly version: string;
  public readonly expected: string;
  public readonly actual: string;

  constructor(version: string, expected: string, actual: string) {
    super(
      `Migration checksum mismatch for "${version}": expected ${expected}, found ${actual}. ` +
        'Already-applied migrations must never be modified.',
    );
    this.name = 'MigrationChecksumError';
    this.version = version;
    this.expected = expected;
    this.actual = actual;
  }
}

function normalizeSql(content: string): string {
  // Normalize CRLF -> LF so checksums are identical across Windows/macOS/Linux checkouts.
  return content.replace(/\r\n/g, '\n');
}

export function computeMigrationChecksum(sql: string): string {
  return createHash('sha256').update(normalizeSql(sql), 'utf8').digest('hex');
}

function ensureHistoryTable(conn: DatabaseConnection): void {
  conn.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      filename TEXT NOT NULL UNIQUE,
      checksum TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);
}

export function getAppliedMigrations(conn: DatabaseConnection): MigrationRecord[] {
  ensureHistoryTable(conn);
  return conn.all<MigrationRecord>(`
    SELECT
      version,
      filename,
      checksum,
      applied_at AS appliedAt
    FROM schema_migrations
    ORDER BY version ASC
  `);
}

/**
 * Runs ordered, forward-only `.sql` migrations atomically inside individual
 * transactions with SHA-256 integrity verification.
 */
export function runMigrations(
  conn: DatabaseConnection,
  migrationsDir?: string,
): MigrationRunSummary {
  const dir = resolveMigrationsDir(migrationsDir);
  ensureHistoryTable(conn);

  const files = readdirSync(dir)
    .filter((file) => /^\d+_[a-zA-Z0-9_-]+\.sql$/.test(file))
    .sort((a, b) => a.localeCompare(b));

  const appliedMap = new Map(getAppliedMigrations(conn).map((row) => [row.version, row]));
  const applied: string[] = [];
  const skipped: string[] = [];

  for (const filename of files) {
    const version = filename.replace(/\.sql$/, '');
    const sql = readFileSync(join(dir, filename), 'utf8');
    const checksum = computeMigrationChecksum(sql);

    const existing = appliedMap.get(version);
    if (existing) {
      if (existing.checksum !== checksum) {
        throw new MigrationChecksumError(version, existing.checksum, checksum);
      }
      skipped.push(version);
      continue;
    }

    try {
      conn.transaction(() => {
        conn.exec(sql);
        conn.run(
          `INSERT INTO schema_migrations (version, filename, checksum, applied_at)
           VALUES (?, ?, ?, ?)`,
          [version, filename, checksum, new Date().toISOString()],
        );
      });
      applied.push(version);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      throw new MigrationError(`Failed to apply migration "${filename}": ${detail}`);
    }
  }

  return {
    applied,
    skipped,
    totalApplied: appliedMap.size + applied.length,
  };
}
