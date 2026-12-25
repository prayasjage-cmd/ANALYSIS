import type { DatabaseDriverStatus } from '@bgmi/shared';

export type SqlParameter = string | number | bigint | Uint8Array | null;

export interface RunResult {
  readonly changes: number;
  readonly lastInsertRowid: number | bigint;
}

/**
 * Driver-independent SQLite adapter contract.
 * Business logic, migrators, seeders, and repositories must depend on this
 * interface rather than importing a specific SQLite driver directly.
 */
export interface DatabaseConnection {
  readonly driver: DatabaseDriverStatus['driver'];
  readonly inTransaction: boolean;
  exec(sql: string): void;
  run(sql: string, params?: readonly SqlParameter[]): RunResult;
  get<TRow = Record<string, unknown>>(
    sql: string,
    params?: readonly SqlParameter[],
  ): TRow | undefined;
  all<TRow = Record<string, unknown>>(sql: string, params?: readonly SqlParameter[]): TRow[];
  pragma<TResult = unknown>(statement: string): TResult;
  transaction<TResult>(fn: () => TResult): TResult;
  close(): void;
}

export interface DatabaseProvider {
  readonly driver: DatabaseDriverStatus['driver'];
  readonly experimental: boolean;
  open(databasePath: string): DatabaseConnection;
  getStatus(): DatabaseDriverStatus;
}
