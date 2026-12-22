import { BetterSqlite3Provider } from './betterSqlite3Provider.js';
import type { DatabaseProvider } from './types.js';

/**
 * Creates the active SQLite database provider.
 *
 * Phase 1 uses `better-sqlite3` (verified compatible with Node.js v26.13.0 on Windows x64).
 * To switch to Node's built-in `node:sqlite` in the future, implement a provider matching
 * `DatabaseProvider` and swap it here without modifying services or routes.
 */
export function createDatabaseProvider(): DatabaseProvider {
  return new BetterSqlite3Provider();
}

export type { DatabaseConnection, DatabaseProvider, RunResult, SqlParameter } from './types.js';
