import { existsSync } from 'node:fs';
import path from 'node:path';
import { config as loadDotenv } from 'dotenv';

let envLoaded = false;

/**
 * Resolve the nearest `.env` file (current directory or monorepo root) so both
 * NestJS runtime and TypeORM CLI/seed scripts share the same environment file.
 */
export function resolveEnvFilePath(): string | undefined {
  const candidates = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), '../../.env'),
    path.resolve(import.meta.dirname, '../../../../.env'),
  ];

  return candidates.find((candidate) => existsSync(candidate));
}

/**
 * Load `.env` once for standalone CLI entry points (migrations and seeds).
 */
export function loadRootEnv(): void {
  if (envLoaded) {
    return;
  }

  const envPath = resolveEnvFilePath();
  if (envPath) {
    loadDotenv({ path: envPath });
  }
  envLoaded = true;
}

/**
 * Read a required environment variable and fail fast if missing or blank.
 */
export function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}
