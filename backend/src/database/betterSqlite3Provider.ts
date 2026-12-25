import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import Database from 'better-sqlite3';
import type { DatabaseDriverStatus } from '@bgmi/shared';
import type {
  DatabaseConnection,
  DatabaseProvider,
  RunResult,
  SqlParameter,
} from './types.js';

export const SQLITE_BUSY_TIMEOUT_MS = 5000;

class BetterSqlite3Connection implements DatabaseConnection {
  public readonly driver = 'better-sqlite3' as const;
  private readonly db: Database.Database;

  constructor(databasePath: string) {
    if (databasePath !== ':memory:') {
      const absolutePath = resolve(databasePath);
      mkdirSync(dirname(absolutePath), { recursive: true });
      this.db = new Database(absolutePath);
    } else {
      this.db = new Database(':memory:');
    }

    // Required SQLite configuration for local-first analytical workstation.
    this.db.pragma('foreign_keys = ON');
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('synchronous = NORMAL');
    this.db.pragma(`busy_timeout = ${SQLITE_BUSY_TIMEOUT_MS}`);
  }

  public get inTransaction(): boolean {
    return this.db.inTransaction;
  }

  public exec(sql: string): void {
    this.db.exec(sql);
  }

  public run(sql: string, params: readonly SqlParameter[] = []): RunResult {
    const result = this.db.prepare(sql).run(...params);
    return {
      changes: result.changes,
      lastInsertRowid: result.lastInsertRowid,
    };
  }

  public get<TRow = Record<string, unknown>>(
    sql: string,
    params: readonly SqlParameter[] = [],
  ): TRow | undefined {
    return this.db.prepare(sql).get(...params) as TRow | undefined;
  }

  public all<TRow = Record<string, unknown>>(
    sql: string,
    params: readonly SqlParameter[] = [],
  ): TRow[] {
    return this.db.prepare(sql).all(...params) as TRow[];
  }

  public pragma<TResult = unknown>(statement: string): TResult {
    return this.db.pragma(statement, { simple: true }) as TResult;
  }

  public transaction<TResult>(fn: () => TResult): TResult {
    // better-sqlite3 automatically uses SAVEPOINTs when nested inside an active transaction.
    return this.db.transaction(fn)();
  }

  public close(): void {
    this.db.close();
  }
}

export class BetterSqlite3Provider implements DatabaseProvider {
  public readonly driver = 'better-sqlite3' as const;
  public readonly experimental = false;
  private cachedStatus: DatabaseDriverStatus | null = null;

  public open(databasePath: string): DatabaseConnection {
    return new BetterSqlite3Connection(databasePath);
  }

  public getStatus(): DatabaseDriverStatus {
    if (this.cachedStatus) {
      return this.cachedStatus;
    }

    let db: Database.Database | undefined;
    try {
      db = new Database(':memory:');
      const row = db.prepare('SELECT sqlite_version() AS version').get() as
        | { version?: string }
        | undefined;
      this.cachedStatus = {
        driver: this.driver,
        status: 'ready',
        experimental: this.experimental,
        sqliteVersion: row?.version ?? null,
      };
    } catch {
      this.cachedStatus = {
        driver: this.driver,
        status: 'error',
        experimental: this.experimental,
        sqliteVersion: null,
      };
    } finally {
      db?.close();
    }

    return this.cachedStatus;
  }
}
