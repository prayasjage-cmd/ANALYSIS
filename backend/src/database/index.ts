import { BetterSqlite3Provider } from './betterSqlite3Provider.js';
import type { DatabaseProvider } from './types.js';

/**
 * Creates the active SQLite database provider.
 *
 * Phase 1–3 use `better-sqlite3` (verified compatible with Node.js v26.13.0 on Windows x64).
 * To switch to Node's built-in `node:sqlite` in the future, implement a provider matching
 * `DatabaseProvider` and swap it here without modifying services, repositories, or routes.
 */
export function createDatabaseProvider(): DatabaseProvider {
  return new BetterSqlite3Provider();
}

export { DatabaseManager, type DatabaseInitResult } from './databaseManager.js';
export {
  MigrationChecksumError,
  MigrationError,
  computeMigrationChecksum,
  getAppliedMigrations,
  runMigrations,
  type MigrationRecord,
  type MigrationRunSummary,
} from './migrator.js';
export { REPO_ROOT, resolveDatabasePath, resolveMigrationsDir } from './paths.js';
export { createRepositories, type Repositories } from './repositories.js';
export { seedCanonicalMaps, type SeedResult } from './seeder.js';
export type { DatabaseConnection, DatabaseProvider, RunResult, SqlParameter } from './types.js';
