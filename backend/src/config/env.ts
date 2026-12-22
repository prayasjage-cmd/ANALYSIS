import { config as loadDotenv } from 'dotenv';
import { serverEnvSchema, type ServerEnv } from '@bgmi/shared';

export class ConfigValidationError extends Error {
  public readonly issues: string[];

  constructor(issues: string[]) {
    super(`Invalid application configuration:\n${issues.map((i) => `  - ${i}`).join('\n')}`);
    this.name = 'ConfigValidationError';
    this.issues = issues;
  }
}

export function loadEnvFile(): void {
  // Load .env from repo root or backend cwd when present; defaults apply if absent.
  loadDotenv({ quiet: true });
}

export function parseConfig(rawEnv: Record<string, string | undefined>): ServerEnv {
  const result = serverEnvSchema.safeParse(rawEnv);
  if (!result.success) {
    const issues = result.error.issues.map((issue) => {
      const path = issue.path.length > 0 ? issue.path.join('.') : 'env';
      return `${path}: ${issue.message}`;
    });
    throw new ConfigValidationError(issues);
  }
  return result.data;
}

export function loadConfig(): ServerEnv {
  loadEnvFile();
  return parseConfig(process.env);
}
