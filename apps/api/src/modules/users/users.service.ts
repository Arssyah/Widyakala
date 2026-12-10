import crypto from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import argon2 from 'argon2';
import { type DataSource, In, IsNull, type Repository } from 'typeorm';
import { Role } from '../access/entities/role.entity.js';
import { UserRole } from '../access/entities/user-role.entity.js';
import { AuditService } from '../audit/audit.service.js';
import { AuthSession } from '../auth/entities/auth-session.entity.js';
import type { CreateUserDto } from './dto/create-user.dto.js';
import type { UpdateUserDto } from './dto/update-user.dto.js';
import { User, type UserType } from './entities/user.entity.js';
import {
  cleanupExcuseFilesOnDisk,
  collectUserDeletionSnapshot,
  type UserRelatedDataSummary,
} from './user-deletion.helper.js';

const TEMP_PASSWORD_ALPHABET =
  'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
const TEMP_PASSWORD_LENGTH = 12;

export interface UserSummaryView {
  id: string;
  loginId: string;
  userType: UserType;
  fullName: string;
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  roles: string[];
}

@Injectable()
export class UsersService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Role) private readonly roleRepo: Repository<Role>,
    @InjectRepository(UserRole) private readonly userRoleRepo: Repository<UserRole>,
    @InjectRepository(AuthSession)
    private readonly sessionRepo: Repository<AuthSession>,
    private readonly auditService: AuditService,
  ) {}

  private generateTemporaryPassword(): string {
    let result = '';
    for (let i = 0; i < TEMP_PASSWORD_LENGTH; i += 1) {
      const idx = crypto.randomInt(0, TEMP_PASSWORD_ALPHABET.length);
      result += TEMP_PASSWORD_ALPHABET[idx];
    }
    return result;
  }

  private toSummary(user: User, roles: string[]): UserSummaryView {
    return {
      id: user.id,
      loginId: user.loginId,
      userType: user.userType,
      fullName: user.fullName,
      isActive: user.isActive,
      mustChangePassword: user.mustChangePassword,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      roles,
    };
  }

  private async getRoleCodesForUser(userId: string): Promise<string[]> {
    const assignments = await this.userRoleRepo.find({
      where: { userId },
      relations: { role: true },
    });
    return assignments.map((item) => item.role.code).sort();
  }

  async listUsers(): Promise<UserSummaryView[]> {
    const [users, userRoles] = await Promise.all([
      this.userRepo.find({ order: { createdAt: 'ASC' } }),
      this.userRoleRepo.find({ relations: { role: true } }),
    ]);

    const rolesByUser = new Map<string, string[]>();
    for (const assignment of userRoles) {
      const list = rolesByUser.get(assignment.userId) ?? [];
      list.push(assignment.role.code);
      rolesByUser.set(assignment.userId, list);
    }

    return users.map((user) =>
      this.toSummary(user, (rolesByUser.get(user.id) ?? []).sort()),
    );
  }

  async createUser(
    dto: CreateUserDto,
    actorUserId: string,
  ): Promise<{ user: UserSummaryView; temporaryPassword: string }> {
    const loginId = dto.loginId.trim();
    const fullName = dto.fullName.trim();
    if (!loginId || !fullName) {
      throw new BadRequestException('ID login dan nama lengkap wajib diisi');
    }

    const existing = await this.userRepo.findOneBy({ loginId });
    if (existing) {
      throw new ConflictException('ID login sudah digunakan');
    }

    const roleIds = dto.roleIds ?? [];
    let resolvedRoles: Role[] = [];
    if (roleIds.length > 0) {
      resolvedRoles = await this.roleRepo.findBy({ id: In(roleIds) });
      if (resolvedRoles.length !== roleIds.length) {
        throw new BadRequestException('Sebagian ID peran tidak ditemukan');
      }
    }

    const temporaryPassword = this.generateTemporaryPassword();
    const passwordHash = await argon2.hash(temporaryPassword, {
      type: argon2.argon2id,
    });

    const savedUser = await this.dataSource.transaction(async (manager) => {
      const txUserRepo = manager.getRepository(User);
      const txUserRoleRepo = manager.getRepository(UserRole);

      const created = txUserRepo.create({
        loginId,
        userType: dto.userType,
        fullName,
        passwordHash,
        mustChangePassword: true,
        isActive: true,
      });
      const persisted = await txUserRepo.save(created);

      if (roleIds.length > 0) {
        await txUserRoleRepo.insert(
          roleIds.map((roleId) => ({ userId: persisted.id, roleId })),
        );
      }

      return persisted;
    });

    const roleCodes = resolvedRoles.map((r) => r.code).sort();
    await this.auditService.record({
      actorUserId,
      action: 'users.created',
      entity: 'users',
      entityId: savedUser.id,
      meta: { loginId, userType: dto.userType, roleCodes },
    });

    return {
      user: this.toSummary(savedUser, roleCodes),
      temporaryPassword,
    };
  }

  async updateUser(
    userId: string,
    dto: UpdateUserDto,
    actorUserId: string,
  ): Promise<{ user: UserSummaryView }> {
    const user = await this.userRepo.findOneBy({ id: userId });
    if (!user) {
      throw new NotFoundException('Pengguna tidak ditemukan');
    }

    const before = {
      loginId: user.loginId,
      fullName: user.fullName,
      userType: user.userType,
    };

    if (dto.loginId !== undefined) {
      const nextLoginId = dto.loginId.trim();
      if (!nextLoginId) {
        throw new BadRequestException('ID login wajib diisi');
      }
      if (nextLoginId.toLowerCase() !== user.loginId.toLowerCase()) {
        const conflict = await this.userRepo
          .createQueryBuilder('u')
          .where('LOWER(u.login_id) = LOWER(:loginId)', { loginId: nextLoginId })
          .andWhere('u.id <> :id', { id: user.id })
          .getOne();
        if (conflict) {
          throw new ConflictException('ID login sudah digunakan');
        }
      }
      user.loginId = nextLoginId;
    }

    if (dto.fullName !== undefined) {
      const nextFullName = dto.fullName.trim();
      if (!nextFullName) {
        throw new BadRequestException('Nama lengkap wajib diisi');
      }
      user.fullName = nextFullName;
    }

    if (dto.userType !== undefined) {
      user.userType = dto.userType;
    }

    await this.userRepo.save(user);

    await this.auditService.record({
      actorUserId,
      action: 'users.updated',
      entity: 'users',
      entityId: user.id,
      meta: {
        before,
        after: {
          loginId: user.loginId,
          fullName: user.fullName,
          userType: user.userType,
        },
      },
    });

    const roles = await this.getRoleCodesForUser(user.id);
    return { user: this.toSummary(user, roles) };
  }

  async updateStatus(
    userId: string,
    isActive: boolean,
    actorUserId: string,
  ): Promise<{ user: UserSummaryView }> {
    if (userId === actorUserId && !isActive) {
      throw new BadRequestException('Tidak dapat menonaktifkan akun sendiri');
    }

    const user = await this.userRepo.findOneBy({ id: userId });
    if (!user) {
      throw new NotFoundException('Pengguna tidak ditemukan');
    }

    user.isActive = isActive;
    await this.userRepo.save(user);

    if (!isActive) {
      await this.sessionRepo.update(
        { userId: user.id, revokedAt: IsNull() },
        { revokedAt: new Date() },
      );
    }

    await this.auditService.record({
      actorUserId,
      action: 'users.status_updated',
      entity: 'users',
      entityId: user.id,
      meta: { isActive },
    });

    const roles = await this.getRoleCodesForUser(user.id);
    return { user: this.toSummary(user, roles) };
  }

  async resetPassword(
    userId: string,
    actorUserId: string,
  ): Promise<{ user: UserSummaryView; temporaryPassword: string }> {
    const user = await this.userRepo.findOneBy({ id: userId });
    if (!user) {
      throw new NotFoundException('Pengguna tidak ditemukan');
    }

    const temporaryPassword = this.generateTemporaryPassword();
    user.passwordHash = await argon2.hash(temporaryPassword, {
      type: argon2.argon2id,
    });
    user.mustChangePassword = true;
    user.passwordChangeCount = 0;
    user.failedLoginAttempts = 0;
    user.lockedUntil = null;
    await this.userRepo.save(user);

    await this.sessionRepo.update(
      { userId: user.id, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );

    await this.auditService.record({
      actorUserId,
      action: 'users.password_reset',
      entity: 'users',
      entityId: user.id,
      meta: { loginId: user.loginId },
    });

    const roles = await this.getRoleCodesForUser(user.id);
    return {
      user: this.toSummary(user, roles),
      temporaryPassword,
    };
  }

  async deleteUser(
    userId: string,
    actorUserId: string,
  ): Promise<{ deleted: true; id: string; relatedDataSummary: UserRelatedDataSummary }> {
    if (userId === actorUserId) {
      throw new BadRequestException('Tidak dapat menghapus akun sendiri');
    }

    const user = await this.userRepo.findOneBy({ id: userId });
    if (!user) {
      throw new NotFoundException('Pengguna tidak ditemukan');
    }

    const roles = await this.getRoleCodesForUser(user.id);

    const { relatedDataSummary, excuseStoragePaths } =
      await this.dataSource.transaction(async (manager) => {
        if (roles.includes('admin')) {
          const otherAdmins = await manager.query<{ count: number }[]>(
            `SELECT COUNT(*)::int AS count
             FROM core.users u
             INNER JOIN core.user_roles ur ON ur.user_id = u.id
             INNER JOIN core.roles r ON r.id = ur.role_id
             WHERE r.code = 'admin' AND u.is_active = true AND u.id <> $1`,
            [user.id],
          );
          if (Number(otherAdmins[0]?.count ?? 0) === 0) {
            throw new BadRequestException(
              'Tidak dapat menghapus satu-satunya akun admin aktif',
            );
          }
        }

        const snapshot = await collectUserDeletionSnapshot(manager, user.id);
        await manager.getRepository(User).delete({ id: user.id });
        return snapshot;
      });

    cleanupExcuseFilesOnDisk(excuseStoragePaths);

    await this.auditService.record({
      actorUserId,
      action: 'users.deleted',
      entity: 'users',
      entityId: user.id,
      meta: {
        loginId: user.loginId,
        fullName: user.fullName,
        userType: user.userType,
        roles,
        relatedDataSummary,
      },
    });

    return {
      deleted: true,
      id: user.id,
      relatedDataSummary,
    };
  }
}
