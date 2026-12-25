import type { DatabaseDriverStatus } from '@bgmi/shared';
import { runMigrations, type MigrationRunSummary } from './migrator.js';
import { resolveDatabasePath } from './paths.js';
import { createRepositories, type Repositories } from './repositories.js';
import { seedCanonicalMaps, type SeedResult } from './seeder.js';
import type { DatabaseConnection, DatabaseProvider } from './types.js';

export interface DatabaseInitResult {
  readonly migrations: MigrationRunSummary;
  readonly seed: SeedResult;
  readonly status: DatabaseDriverStatus;
}

/**
 * Manages the single centralized SQLite connection per backend process:
 * open -> PRAGMAs -> migrations -> idempotent canonical map seed -> graceful close.
 */
export class DatabaseManager {
  private connection: DatabaseConnection | null = null;
  private repositories: Repositories | null = null;
  private cachedStatus: DatabaseDriverStatus | null = null;

  constructor(
    private readonly provider: DatabaseProvider,
    private readonly configuredPath: string,
    private readonly migrationsDir?: string,
  ) {}

  public initialize(): DatabaseInitResult {
    if (this.connection) {
      throw new Error('DatabaseManager is already initialized.');
    }

    const resolvedPath = resolveDatabasePath(this.configuredPath);
    const conn = this.provider.open(resolvedPath);

    try {
      const migrations = runMigrations(conn, this.migrationsDir);
      const seed = seedCanonicalMaps(conn);
      const versionRow = conn.get<{ version: string }>('SELECT sqlite_version() AS version');

      this.connection = conn;
      this.repositories = createRepositories(conn);
      this.cachedStatus = {
        driver: this.provider.driver,
        status: 'ready',
        experimental: this.provider.experimental,
        sqliteVersion: versionRow?.version ?? null,
      };

      return { migrations, seed, status: this.cachedStatus };
    } catch (error) {
      conn.close();
      this.cachedStatus = {
        driver: this.provider.driver,
        status: 'error',
        experimental: this.provider.experimental,
        sqliteVersion: null,
      };
      throw error;
    }
  }

  public getConnection(): DatabaseConnection {
    if (!this.connection) {
      throw new Error('DatabaseManager has not been initialized.');
    }
    return this.connection;
  }

  public getRepositories(): Repositories {
    if (!this.repositories) {
      throw new Error('DatabaseManager has not been initialized.');
    }
    return this.repositories;
  }

  public getStatus(): DatabaseDriverStatus {
    return this.cachedStatus ?? this.provider.getStatus();
  }

  public close(): void {
    if (this.connection) {
      this.connection.close();
      this.connection = null;
      this.repositories = null;
    }
  }
}
