import { registerAs } from '@nestjs/config';
import { loadRootEnv, requireEnv } from './env.js';

export interface AuthConfig {
  jwtAccessSecret: string;
  jwtAccessTtlSeconds: number;
  refreshTtlDays: number;
  cookieSecure: boolean;
  maxFailedAttempts: number;
  lockMinutes: number;
}

function parsePositiveInt(raw: string | undefined, fallback: number, name: string): number {
  if (!raw?.trim()) {
    return fallback;
  }
  const value = Number.parseInt(raw.trim(), 10);
  if (Number.isNaN(value) || value <= 0) {
    throw new Error(`Invalid positive integer for ${name}: ${raw}`);
  }
  return value;
}

export function buildAuthConfig(): AuthConfig {
  loadRootEnv();

  const jwtAccessSecret = requireEnv('JWT_ACCESS_SECRET');
  if (jwtAccessSecret.length < 32) {
    throw new Error('JWT_ACCESS_SECRET must be at least 32 characters long');
  }

  return {
    jwtAccessSecret,
    jwtAccessTtlSeconds: parsePositiveInt(
      process.env.JWT_ACCESS_TTL_SECONDS,
      900,
      'JWT_ACCESS_TTL_SECONDS',
    ),
    refreshTtlDays: parsePositiveInt(process.env.REFRESH_TTL_DAYS, 7, 'REFRESH_TTL_DAYS'),
    cookieSecure: process.env.COOKIE_SECURE?.trim().toLowerCase() === 'true',
    maxFailedAttempts: parsePositiveInt(
      process.env.AUTH_MAX_FAILED_ATTEMPTS,
      5,
      'AUTH_MAX_FAILED_ATTEMPTS',
    ),
    lockMinutes: parsePositiveInt(process.env.AUTH_LOCK_MINUTES, 15, 'AUTH_LOCK_MINUTES'),
  };
}

export default registerAs('auth', (): AuthConfig => buildAuthConfig());
