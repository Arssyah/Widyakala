import 'reflect-metadata';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { DataSource } from 'typeorm';
import { loadTenantConfig } from '../../config/tenant.config.js';
import { AppItem } from '../../modules/access/entities/app.entity.js';
import { RoleAppAccess } from '../../modules/access/entities/role-app-access.entity.js';
import { Role } from '../../modules/access/entities/role.entity.js';
import { AppDataSource } from '../data-source.js';

const DEFAULT_ROLES: ReadonlyArray<{ code: string; name: string }> = [
  { code: 'admin', name: 'Admin Sistem' },
  { code: 'kepala_sekolah', name: 'Kepala Sekolah' },
  { code: 'guru', name: 'Guru' },
  { code: 'wali_kelas', name: 'Wali Kelas' },
  { code: 'staff', name: 'Staff' },
  { code: 'pustakawan', name: 'Petugas Perpustakaan' },
  { code: 'murid', name: 'Murid' },
  { code: 'wali_murid', name: 'Wali Murid' },
];

const DEFAULT_APPS: ReadonlyArray<{ code: string; name: string }> = [
  { code: 'admin-users', name: 'Manajemen Pengguna & Akses' },
  { code: 'academic', name: 'Data Induk Akademik' },
  { code: 'attendance', name: 'Absensi Siswa' },
  { code: 'report-card', name: 'Raport' },
  { code: 'inventory', name: 'Inventaris & Sewa Ruangan' },
  { code: 'library', name: 'Perpustakaan' },
  { code: 'correspondence', name: 'Persuratan & Arsip' },
  { code: 'public-site', name: 'Profil Sekolah, PPDB & Loker' },
];

/**
 * Idempotently seeds baseline roles, portal apps (synced with tenant `enabledApps`),
 * and admin -> admin-users access.
 */
export async function seedAccessBaseline(dataSource: DataSource): Promise<void> {
  const tenant = loadTenantConfig();
  const enabledSet = new Set(tenant.enabledApps);

  const roleRepo = dataSource.getRepository(Role);
  const appRepo = dataSource.getRepository(AppItem);
  const roleAppRepo = dataSource.getRepository(RoleAppAccess);

  for (const def of DEFAULT_ROLES) {
    const existing = await roleRepo.findOneBy({ code: def.code });
    if (!existing) {
      await roleRepo.save(roleRepo.create(def));
    }
  }

  for (const def of DEFAULT_APPS) {
    const isEnabled = enabledSet.has(def.code);
    const existing = await appRepo.findOneBy({ code: def.code });
    if (!existing) {
      await appRepo.save(appRepo.create({ ...def, isEnabled }));
    } else if (existing.isEnabled !== isEnabled) {
      existing.isEnabled = isEnabled;
      await appRepo.save(existing);
    }
  }

  const adminRole = await roleRepo.findOneBy({ code: 'admin' });
  for (const appCode of [
    'admin-users',
    'academic',
    'attendance',
    'report-card',
    'inventory',
    'library',
    'correspondence',
    'public-site',
  ]) {
    if (!enabledSet.has(appCode)) {
      continue;
    }
    const app = await appRepo.findOneBy({ code: appCode });
    if (adminRole && app) {
      const existingLink = await roleAppRepo.findOneBy({
        roleId: adminRole.id,
        appId: app.id,
      });
      if (!existingLink) {
        await roleAppRepo.save(
          roleAppRepo.create({ roleId: adminRole.id, appId: app.id }),
        );
      }
    }
  }
}

async function runStandalone(): Promise<void> {
  await AppDataSource.initialize();
  try {
    await seedAccessBaseline(AppDataSource);
    console.info('Seed complete: baseline roles and tenant portal apps synced.');
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  }
}

const isEntrypoint =
  process.argv[1] !== undefined &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isEntrypoint) {
  runStandalone().catch((error: unknown) => {
    console.error('Access seed failed:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
