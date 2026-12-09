import 'reflect-metadata';
import argon2 from 'argon2';
import { loadRootEnv, requireEnv } from '../../config/env.js';
import { Role } from '../../modules/access/entities/role.entity.js';
import { UserRole } from '../../modules/access/entities/user-role.entity.js';
import { User } from '../../modules/users/entities/user.entity.js';
import { AppDataSource } from '../data-source.js';
import { seedAccessBaseline } from './seed-access.js';

/**
 * Idempotent seed for baseline roles/apps and the initial admin account.
 * Reads credentials from environment variables and never logs passwords or hashes.
 */
async function seedAdmin(): Promise<void> {
  loadRootEnv();

  const loginId = requireEnv('SEED_ADMIN_LOGIN_ID');
  const fullName = requireEnv('SEED_ADMIN_FULL_NAME');
  const initialPassword = requireEnv('SEED_ADMIN_PASSWORD');

  await AppDataSource.initialize();

  try {
    await seedAccessBaseline(AppDataSource);

    const userRepo = AppDataSource.getRepository(User);
    const roleRepo = AppDataSource.getRepository(Role);
    const userRoleRepo = AppDataSource.getRepository(UserRole);

    let admin = await userRepo.findOneBy({ loginId });

    if (admin) {
      console.info(`Seed skipped: user with login_id "${loginId}" already exists.`);
    } else {
      const passwordHash = await argon2.hash(initialPassword, {
        type: argon2.argon2id,
      });

      admin = userRepo.create({
        loginId,
        userType: 'admin',
        fullName,
        passwordHash,
        mustChangePassword: true,
        isActive: true,
      });

      admin = await userRepo.save(admin);
      console.info(`Seed complete: created initial admin "${loginId}".`);
    }

    const adminRole = await roleRepo.findOneBy({ code: 'admin' });
    if (adminRole) {
      const assigned = await userRoleRepo.findOneBy({
        userId: admin.id,
        roleId: adminRole.id,
      });
      if (!assigned) {
        await userRoleRepo.save(
          userRoleRepo.create({ userId: admin.id, roleId: adminRole.id }),
        );
        console.info(`Assigned "admin" role to "${loginId}".`);
      }
    }
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  }
}

seedAdmin().catch((error: unknown) => {
  console.error('Admin seed failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
