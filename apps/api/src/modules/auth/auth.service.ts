import crypto from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import argon2 from 'argon2';
import { IsNull, type Repository } from 'typeorm';
import type { AuthConfig } from '../../config/auth.config.js';
import { UserRole } from '../access/entities/user-role.entity.js';
import { AuditService } from '../audit/audit.service.js';
import { User } from '../users/entities/user.entity.js';
import {
  type AccessTokenPayload,
  type AuthenticatedUser,
  type IssuedAuthResult,
  MAX_SELF_PASSWORD_CHANGES,
  type PublicUserView,
  type RequestMetadata,
} from './auth.types.js';
import type { ChangePasswordDto } from './dto/change-password.dto.js';
import type { LoginDto } from './dto/login.dto.js';
import { AuthSession } from './entities/auth-session.entity.js';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(AuthSession)
    private readonly sessionRepo: Repository<AuthSession>,
    @InjectRepository(UserRole)
    private readonly userRoleRepo: Repository<UserRole>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly auditService: AuditService,
  ) {}

  private getAuthConfig(): AuthConfig {
    const config = this.configService.get<AuthConfig>('auth');
    if (!config) {
      throw new Error('Auth configuration is missing');
    }
    return config;
  }

  private async getUserRoleCodes(userId: string): Promise<string[]> {
    const rows = await this.userRoleRepo.find({
      where: { userId },
      relations: { role: true },
    });
    return rows.map((row) => row.role.code).sort();
  }

  private async toPublicUser(user: User): Promise<PublicUserView> {
    const roles = await this.getUserRoleCodes(user.id);
    return {
      id: user.id,
      loginId: user.loginId,
      userType: user.userType,
      fullName: user.fullName,
      mustChangePassword: user.mustChangePassword,
      passwordChangeCount: user.passwordChangeCount,
      maxPasswordChanges: MAX_SELF_PASSWORD_CHANGES,
      roles,
    };
  }

  private hashRefreshSecret(secret: string): string {
    return crypto.createHash('sha256').update(secret).digest('hex');
  }

  private secretsMatch(computedHex: string, storedHex: string): boolean {
    const a = Buffer.from(computedHex, 'hex');
    const b = Buffer.from(storedHex, 'hex');
    if (a.length === 0 || a.length !== b.length) {
      return false;
    }
    return crypto.timingSafeEqual(a, b);
  }

  private async issueSession(
    user: User,
    meta: RequestMetadata,
  ): Promise<IssuedAuthResult> {
    const authConfig = this.getAuthConfig();
    const sessionId = crypto.randomUUID();
    const rawSecret = crypto.randomBytes(48).toString('base64url');
    const expiresAt = new Date(
      Date.now() + authConfig.refreshTtlDays * 24 * 60 * 60 * 1000,
    );

    const session = this.sessionRepo.create({
      id: sessionId,
      userId: user.id,
      refreshTokenHash: this.hashRefreshSecret(rawSecret),
      expiresAt,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    await this.sessionRepo.save(session);

    const payload: AccessTokenPayload = {
      sub: user.id,
      sid: sessionId,
      loginId: user.loginId,
      userType: user.userType,
    };
    const accessToken = await this.jwtService.signAsync(payload);

    return {
      user: await this.toPublicUser(user),
      accessToken,
      refreshToken: `${sessionId}.${rawSecret}`,
    };
  }

  private async handleFailedPassword(
    user: User,
    meta: RequestMetadata,
  ): Promise<never> {
    const authConfig = this.getAuthConfig();
    const attempts = user.failedLoginAttempts + 1;

    if (attempts >= authConfig.maxFailedAttempts) {
      const lockedUntil = new Date(
        Date.now() + authConfig.lockMinutes * 60 * 1000,
      );
      user.failedLoginAttempts = 0;
      user.lockedUntil = lockedUntil;
      await this.userRepo.save(user);

      await this.auditService.record({
        actorUserId: user.id,
        action: 'auth.account_locked',
        entity: 'users',
        entityId: user.id,
        meta: { ip: meta.ip, lockedUntil: lockedUntil.toISOString() },
      });
    } else {
      user.failedLoginAttempts = attempts;
      await this.userRepo.save(user);

      await this.auditService.record({
        actorUserId: user.id,
        action: 'auth.login_failed',
        entity: 'users',
        entityId: user.id,
        meta: { ip: meta.ip, reason: 'invalid_password', attempts },
      });
    }

    throw new UnauthorizedException('ID login atau password salah');
  }

  async login(dto: LoginDto, meta: RequestMetadata): Promise<IssuedAuthResult> {
    const loginId = dto.loginId.trim();
    const user = await this.userRepo
      .createQueryBuilder('u')
      .where('LOWER(u.login_id) = LOWER(:loginId)', { loginId })
      .getOne();

    if (!user) {
      await this.auditService.record({
        actorUserId: null,
        action: 'auth.login_failed',
        entity: 'users',
        entityId: null,
        meta: { loginId, ip: meta.ip, reason: 'user_not_found' },
      });
      throw new UnauthorizedException('ID login atau password salah');
    }

    if (!user.isActive) {
      await this.auditService.record({
        actorUserId: user.id,
        action: 'auth.login_failed',
        entity: 'users',
        entityId: user.id,
        meta: { ip: meta.ip, reason: 'inactive_user' },
      });
      throw new UnauthorizedException('Akun tidak aktif');
    }

    const now = new Date();
    if (user.lockedUntil && user.lockedUntil > now) {
      await this.auditService.record({
        actorUserId: user.id,
        action: 'auth.login_blocked_locked',
        entity: 'users',
        entityId: user.id,
        meta: { ip: meta.ip, lockedUntil: user.lockedUntil.toISOString() },
      });
      throw new HttpException(
        {
          code: 'ACCOUNT_LOCKED',
          message:
            'Akun terkunci sementara karena terlalu banyak percobaan login gagal',
          lockedUntil: user.lockedUntil.toISOString(),
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const passwordValid = await argon2.verify(user.passwordHash, dto.password);
    if (!passwordValid) {
      await this.handleFailedPassword(user, meta);
    }

    user.failedLoginAttempts = 0;
    user.lockedUntil = null;
    user.lastLoginAt = now;
    await this.userRepo.save(user);

    const result = await this.issueSession(user, meta);
    await this.auditService.record({
      actorUserId: user.id,
      action: 'auth.login_success',
      entity: 'auth_sessions',
      entityId: result.refreshToken.split('.')[0] ?? null,
      meta: { ip: meta.ip, mustChangePassword: user.mustChangePassword },
    });

    return result;
  }

  async refresh(
    rawRefreshToken: string | undefined,
    meta: RequestMetadata,
  ): Promise<IssuedAuthResult> {
    if (!rawRefreshToken) {
      throw new UnauthorizedException('Refresh token tidak ditemukan');
    }

    const parts = rawRefreshToken.split('.');
    if (parts.length !== 2 || !UUID_PATTERN.test(parts[0]) || !parts[1]) {
      throw new UnauthorizedException('Format refresh token tidak valid');
    }

    const [sessionId, rawSecret] = parts;
    const session = await this.sessionRepo.findOne({
      where: { id: sessionId },
      relations: { user: true },
    });

    if (!session) {
      throw new UnauthorizedException('Sesi tidak ditemukan');
    }

    const computedHash = this.hashRefreshSecret(rawSecret);
    const matches = this.secretsMatch(computedHash, session.refreshTokenHash);

    if (session.revokedAt !== null) {
      // Reuse of a rotated/revoked refresh token signals possible theft; revoke all user sessions.
      await this.sessionRepo.update(
        { userId: session.userId, revokedAt: IsNull() },
        { revokedAt: new Date() },
      );
      await this.auditService.record({
        actorUserId: session.userId,
        action: 'auth.refresh_reuse_detected',
        entity: 'auth_sessions',
        entityId: session.id,
        meta: { ip: meta.ip },
      });
      throw new UnauthorizedException('Sesi tidak valid, silakan login ulang');
    }

    if (!matches || session.expiresAt <= new Date() || !session.user?.isActive) {
      throw new UnauthorizedException('Refresh token tidak valid atau kedaluwarsa');
    }

    session.revokedAt = new Date();
    await this.sessionRepo.save(session);

    const rotated = await this.issueSession(session.user, meta);
    await this.auditService.record({
      actorUserId: session.user.id,
      action: 'auth.refresh_success',
      entity: 'auth_sessions',
      entityId: rotated.refreshToken.split('.')[0] ?? null,
      meta: { ip: meta.ip, previousSessionId: session.id },
    });

    return rotated;
  }

  async changePassword(
    authUser: AuthenticatedUser,
    dto: ChangePasswordDto,
    meta: RequestMetadata,
  ): Promise<IssuedAuthResult> {
    if (dto.newPassword === dto.currentPassword) {
      throw new BadRequestException(
        'Password baru harus berbeda dari password saat ini',
      );
    }

    const user = await this.userRepo.findOneBy({ id: authUser.id });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Akun tidak aktif atau tidak ditemukan');
    }

    const isSelfServiceChange = !user.mustChangePassword;
    if (isSelfServiceChange && user.passwordChangeCount >= MAX_SELF_PASSWORD_CHANGES) {
      await this.auditService.record({
        actorUserId: user.id,
        action: 'auth.password_change_blocked',
        entity: 'users',
        entityId: user.id,
        meta: {
          ip: meta.ip,
          passwordChangeCount: user.passwordChangeCount,
        },
      });
      throw new ForbiddenException(
        `Batas ubah password mandiri (${MAX_SELF_PASSWORD_CHANGES} kali) telah tercapai. Hubungi admin sekolah untuk reset password.`,
      );
    }

    const currentValid = await argon2.verify(user.passwordHash, dto.currentPassword);
    if (!currentValid) {
      await this.auditService.record({
        actorUserId: user.id,
        action: 'auth.password_change_failed',
        entity: 'users',
        entityId: user.id,
        meta: { ip: meta.ip, reason: 'invalid_current_password' },
      });
      throw new UnauthorizedException('Password saat ini salah');
    }

    user.passwordHash = await argon2.hash(dto.newPassword, {
      type: argon2.argon2id,
    });
    if (isSelfServiceChange) {
      user.passwordChangeCount += 1;
    }
    user.mustChangePassword = false;
    user.failedLoginAttempts = 0;
    user.lockedUntil = null;
    await this.userRepo.save(user);

    // Revoke all existing sessions so stolen/old tokens stop working after password change.
    await this.sessionRepo.update(
      { userId: user.id, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );

    const freshSession = await this.issueSession(user, meta);
    await this.auditService.record({
      actorUserId: user.id,
      action: 'auth.password_changed',
      entity: 'users',
      entityId: user.id,
      meta: { ip: meta.ip },
    });

    return freshSession;
  }

  async logout(
    sessionId: string | undefined,
    actorUserId: string | undefined,
    meta: RequestMetadata,
  ): Promise<void> {
    if (sessionId && UUID_PATTERN.test(sessionId)) {
      await this.sessionRepo.update(
        { id: sessionId, revokedAt: IsNull() },
        { revokedAt: new Date() },
      );
    }

    if (actorUserId) {
      await this.auditService.record({
        actorUserId,
        action: 'auth.logout',
        entity: 'auth_sessions',
        entityId: sessionId ?? null,
        meta: { ip: meta.ip },
      });
    }
  }

  async getProfile(userId: string): Promise<PublicUserView> {
    const user = await this.userRepo.findOneBy({ id: userId });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Akun tidak aktif atau tidak ditemukan');
    }
    return this.toPublicUser(user);
  }
}
