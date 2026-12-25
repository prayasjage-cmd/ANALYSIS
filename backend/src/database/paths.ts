import { isAbsolute, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * Resolves the repository root regardless of whether executed from
 * `backend/src/database/` (tsx/vitest) or `backend/dist/database/` (node).
 */
export const REPO_ROOT = resolve(__dirname, '../../..');

export function resolveMigrationsDir(customDir?: string): string {
  if (customDir) {
    return isAbsolute(customDir) ? customDir : resolve(REPO_ROOT, customDir);
  }
  return resolve(REPO_ROOT, 'database', 'migrations');
}

export function resolveDatabasePath(configuredPath: string): string {
  if (configuredPath === ':memory:') {
    return ':memory:';
  }
  return isAbsolute(configuredPath) ? configuredPath : resolve(REPO_ROOT, configuredPath);
}
