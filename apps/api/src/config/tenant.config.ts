import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { registerAs } from '@nestjs/config';
import { loadRootEnv } from './env.js';

export interface TenantReportCardConfig {
  academicTermSystem: 'semester';
  showRanking: boolean;
}

export interface TenantConfig {
  code: string;
  tenantDir: string;
  name: string;
  levelCode: string;
  domain: string;
  primaryColor: string;
  logoFilePath: string | null;
  enabledApps: string[];
  reportCard: TenantReportCardConfig;
}

const TENANT_CODE_PATTERN = /^[a-z0-9-]+$/;
const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

function resolveTenantDir(tenantCode: string): string {
  const explicitDir = process.env.TENANT_DIR?.trim();
  if (explicitDir) {
    const resolved = path.resolve(explicitDir);
    if (!existsSync(resolved)) {
      throw new Error(`TENANT_DIR does not exist: ${resolved}`);
    }
    return resolved;
  }

  const candidates = [
    path.resolve(process.cwd(), 'infra/tenants', tenantCode),
    path.resolve(process.cwd(), '../../infra/tenants', tenantCode),
    path.resolve(import.meta.dirname, '../../../../infra/tenants', tenantCode),
  ];

  const found = candidates.find((dir) => existsSync(path.join(dir, 'tenant.json')));
  if (!found) {
    throw new Error(
      `Tenant configuration directory not found for TENANT_CODE="${tenantCode}"`,
    );
  }
  return found;
}

function resolveLogoPath(tenantDir: string, logoFile: unknown): string | null {
  if (typeof logoFile !== 'string' || !logoFile.trim()) {
    return null;
  }

  const trimmed = logoFile.trim();
  const resolved = path.resolve(tenantDir, trimmed);
  const relative = path.relative(tenantDir, resolved);

  // Reject path traversal outside the tenant folder.
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error(`Invalid tenant logoFile path: ${trimmed}`);
  }

  return existsSync(resolved) ? resolved : null;
}

export function loadTenantConfig(): TenantConfig {
  loadRootEnv();

  const tenantCode = process.env.TENANT_CODE?.trim() || 'example-sd';
  if (!TENANT_CODE_PATTERN.test(tenantCode)) {
    throw new Error(`Invalid TENANT_CODE "${tenantCode}"`);
  }

  const tenantDir = resolveTenantDir(tenantCode);
  const jsonPath = path.join(tenantDir, 'tenant.json');
  if (!existsSync(jsonPath)) {
    throw new Error(`Missing tenant.json in ${tenantDir}`);
  }

  const raw = JSON.parse(readFileSync(jsonPath, 'utf8')) as Record<string, unknown>;

  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  if (!name) {
    throw new Error(`Missing "name" in ${jsonPath}`);
  }

  const levelCode =
    typeof raw.levelCode === 'string' && raw.levelCode.trim()
      ? raw.levelCode.trim()
      : 'SD';

  const domain =
    typeof raw.domain === 'string' && raw.domain.trim()
      ? raw.domain.trim()
      : 'localhost';

  const primaryColorRaw =
    typeof raw.primaryColor === 'string' ? raw.primaryColor.trim() : '';
  const primaryColor = HEX_COLOR_PATTERN.test(primaryColorRaw)
    ? primaryColorRaw
    : '#1d4ed8';

  const enabledApps = Array.isArray(raw.enabledApps)
    ? raw.enabledApps.filter((item): item is string => typeof item === 'string')
    : ['admin-users'];

  const reportRaw =
    raw.reportCard && typeof raw.reportCard === 'object'
      ? (raw.reportCard as Record<string, unknown>)
      : {};

  return {
    code: typeof raw.code === 'string' && raw.code.trim() ? raw.code.trim() : tenantCode,
    tenantDir,
    name,
    levelCode,
    domain,
    primaryColor,
    logoFilePath: resolveLogoPath(tenantDir, raw.logoFile),
    enabledApps,
    reportCard: {
      academicTermSystem: 'semester',
      showRanking:
        typeof reportRaw.showRanking === 'boolean' ? reportRaw.showRanking : true,
    },
  };
}

export default registerAs('tenant', (): TenantConfig => loadTenantConfig());
