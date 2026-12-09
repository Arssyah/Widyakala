import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { type DataSource, In, type Repository } from 'typeorm';
import { AuditService } from '../audit/audit.service.js';
import { User } from '../users/entities/user.entity.js';
import type { UserAppOverrideItemDto } from './dto/set-user-app-overrides.dto.js';
import { AppItem } from './entities/app.entity.js';
import { RoleAppAccess } from './entities/role-app-access.entity.js';
import { Role } from './entities/role.entity.js';
import { UserAppAccess } from './entities/user-app-access.entity.js';
import { UserRole } from './entities/user-role.entity.js';

export interface UserAppAccessView {
  id: string;
  code: string;
  name: string;
  isEnabled: boolean;
  isAllowed: boolean;
}

export interface RoleWithAppsView {
  id: string;
  code: string;
  name: string;
  appIds: string[];
}

@Injectable()
export class AccessService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    @InjectRepository(Role) private readonly roleRepo: Repository<Role>,
    @InjectRepository(UserRole) private readonly userRoleRepo: Repository<UserRole>,
    @InjectRepository(AppItem) private readonly appRepo: Repository<AppItem>,
    @InjectRepository(RoleAppAccess)
    private readonly roleAppRepo: Repository<RoleAppAccess>,
    @InjectRepository(UserAppAccess)
    private readonly userAppRepo: Repository<UserAppAccess>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    private readonly auditService: AuditService,
  ) {}

  async getUserRoleCodes(userId: string): Promise<string[]> {
    const assignments = await this.userRoleRepo.find({
      where: { userId },
      relations: { role: true },
    });
    return assignments.map((item) => item.role.code).sort();
  }

  /**
   * Computes effective portal app access per ARCHITECTURE.md 7.1:
   * `apps.is_enabled` AND (`role_app_access` OR `user_app_access.is_allowed = true`)
   * EXCEPT when `user_app_access.is_allowed = false`.
   */
  async getUserApps(userId: string): Promise<UserAppAccessView[]> {
    const [apps, userRoles, userOverrides] = await Promise.all([
      this.appRepo.find({ order: { code: 'ASC' } }),
      this.userRoleRepo.findBy({ userId }),
      this.userAppRepo.findBy({ userId }),
    ]);

    const roleIds = userRoles.map((item) => item.roleId);
    const roleAccessRows =
      roleIds.length > 0
        ? await this.roleAppRepo.findBy({ roleId: In(roleIds) })
        : [];

    const roleAppIds = new Set(roleAccessRows.map((row) => row.appId));
    const overrideMap = new Map(
      userOverrides.map((row) => [row.appId, row.isAllowed]),
    );

    return apps.map((app) => {
      const override = overrideMap.get(app.id);
      const allowedByRole = roleAppIds.has(app.id);
      const isAllowed =
        app.isEnabled &&
        (override === true || (allowedByRole && override !== false));

      return {
        id: app.id,
        code: app.code,
        name: app.name,
        isEnabled: app.isEnabled,
        isAllowed,
      };
    });
  }

  async canUserAccessApp(userId: string, appCode: string): Promise<boolean> {
    const app = await this.appRepo.findOneBy({ code: appCode });
    if (!app || !app.isEnabled) {
      return false;
    }

    const override = await this.userAppRepo.findOneBy({
      userId,
      appId: app.id,
    });
    if (override !== null) {
      return override.isAllowed;
    }

    const userRoles = await this.userRoleRepo.findBy({ userId });
    if (userRoles.length === 0) {
      return false;
    }

    const roleAccessCount = await this.roleAppRepo.countBy({
      appId: app.id,
      roleId: In(userRoles.map((item) => item.roleId)),
    });
    return roleAccessCount > 0;
  }

  async listRoles(): Promise<RoleWithAppsView[]> {
    const [roles, roleApps] = await Promise.all([
      this.roleRepo.find({ order: { code: 'ASC' } }),
      this.roleAppRepo.find(),
    ]);

    const appMap = new Map<string, string[]>();
    for (const row of roleApps) {
      const list = appMap.get(row.roleId) ?? [];
      list.push(row.appId);
      appMap.set(row.roleId, list);
    }

    return roles.map((role) => ({
      id: role.id,
      code: role.code,
      name: role.name,
      appIds: appMap.get(role.id) ?? [],
    }));
  }

  async listApps(): Promise<AppItem[]> {
    return this.appRepo.find({ order: { code: 'ASC' } });
  }

  async getUserAppOverrides(
    userId: string,
  ): Promise<Array<{ appId: string; isAllowed: boolean }>> {
    const user = await this.userRepo.findOneBy({ id: userId });
    if (!user) {
      throw new NotFoundException('Pengguna tidak ditemukan');
    }
    const rows = await this.userAppRepo.findBy({ userId });
    return rows.map((row) => ({ appId: row.appId, isAllowed: row.isAllowed }));
  }

  async setRoleApps(
    roleId: string,
    appIds: string[],
    actorUserId: string,
  ): Promise<{ roleId: string; appIds: string[] }> {
    const role = await this.roleRepo.findOneBy({ id: roleId });
    if (!role) {
      throw new NotFoundException('Peran tidak ditemukan');
    }

    if (appIds.length > 0) {
      const foundApps = await this.appRepo.findBy({ id: In(appIds) });
      if (foundApps.length !== appIds.length) {
        throw new BadRequestException('Sebagian ID aplikasi tidak ditemukan');
      }
    }

    await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(RoleAppAccess);
      await repo.delete({ roleId });
      if (appIds.length > 0) {
        await repo.insert(appIds.map((appId) => ({ roleId, appId })));
      }
    });

    await this.auditService.record({
      actorUserId,
      action: 'access.role_apps_updated',
      entity: 'roles',
      entityId: roleId,
      meta: { roleCode: role.code, appIds },
    });

    return { roleId, appIds };
  }

  async setUserRoles(
    userId: string,
    roleIds: string[],
    actorUserId: string,
  ): Promise<{ userId: string; roleIds: string[] }> {
    const user = await this.userRepo.findOneBy({ id: userId });
    if (!user) {
      throw new NotFoundException('Pengguna tidak ditemukan');
    }

    if (roleIds.length > 0) {
      const foundRoles = await this.roleRepo.findBy({ id: In(roleIds) });
      if (foundRoles.length !== roleIds.length) {
        throw new BadRequestException('Sebagian ID peran tidak ditemukan');
      }
    }

    await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(UserRole);
      await repo.delete({ userId });
      if (roleIds.length > 0) {
        await repo.insert(roleIds.map((roleId) => ({ userId, roleId })));
      }
    });

    await this.auditService.record({
      actorUserId,
      action: 'access.user_roles_updated',
      entity: 'users',
      entityId: userId,
      meta: { roleIds },
    });

    return { userId, roleIds };
  }

  async setUserAppOverrides(
    userId: string,
    overrides: UserAppOverrideItemDto[],
    actorUserId: string,
  ): Promise<{ userId: string; overrides: UserAppOverrideItemDto[] }> {
    const user = await this.userRepo.findOneBy({ id: userId });
    if (!user) {
      throw new NotFoundException('Pengguna tidak ditemukan');
    }

    const uniqueAppIds = new Set(overrides.map((item) => item.appId));
    if (uniqueAppIds.size !== overrides.length) {
      throw new BadRequestException('Terdapat ID aplikasi duplikat');
    }

    if (overrides.length > 0) {
      const appIds = [...uniqueAppIds];
      const foundApps = await this.appRepo.findBy({ id: In(appIds) });
      if (foundApps.length !== appIds.length) {
        throw new BadRequestException('Sebagian ID aplikasi tidak ditemukan');
      }
    }

    await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(UserAppAccess);
      await repo.delete({ userId });
      if (overrides.length > 0) {
        await repo.insert(
          overrides.map((item) => ({
            userId,
            appId: item.appId,
            isAllowed: item.isAllowed,
          })),
        );
      }
    });

    await this.auditService.record({
      actorUserId,
      action: 'access.user_apps_updated',
      entity: 'users',
      entityId: userId,
      meta: { overrides },
    });

    return { userId, overrides };
  }
}
