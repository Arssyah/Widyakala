import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import type { Request } from 'express';
import { type Repository, IsNull } from 'typeorm';
import type { AuthConfig } from '../../../config/auth.config.js';
import { User } from '../../users/entities/user.entity.js';
import {
  ACCESS_TOKEN_COOKIE,
  type AccessTokenPayload,
  type AuthenticatedUser,
} from '../auth.types.js';
import { ALLOW_PENDING_PASSWORD_CHANGE_KEY } from '../decorators/allow-pending-password-change.decorator.js';
import { AuthSession } from '../entities/auth-session.entity.js';

type RequestWithUser = Request & { user?: AuthenticatedUser };

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly reflector: Reflector,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(AuthSession)
    private readonly sessionRepo: Repository<AuthSession>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const cookies = request.cookies as Record<string, string | undefined> | undefined;
    const token = cookies?.[ACCESS_TOKEN_COOKIE];

    if (!token) {
      throw new UnauthorizedException('Sesi login tidak ditemukan');
    }

    const authConfig = this.configService.get<AuthConfig>('auth');
    if (!authConfig) {
      throw new Error('Auth configuration is missing');
    }

    let payload: AccessTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<AccessTokenPayload>(token, {
        secret: authConfig.jwtAccessSecret,
      });
    } catch {
      throw new UnauthorizedException('Token sesi tidak valid atau kedaluwarsa');
    }

    const session = await this.sessionRepo.findOneBy({
      id: payload.sid,
      userId: payload.sub,
      revokedAt: IsNull(),
    });

    if (!session || session.expiresAt <= new Date()) {
      throw new UnauthorizedException('Sesi telah berakhir atau dicabut');
    }

    const user = await this.userRepo.findOneBy({ id: payload.sub });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Akun tidak aktif atau tidak ditemukan');
    }

    const allowPendingPasswordChange = this.reflector.getAllAndOverride<boolean>(
      ALLOW_PENDING_PASSWORD_CHANGE_KEY,
      [context.getHandler(), context.getClass()],
    );

    // Enforce initial password change on the backend so UI bypasses cannot access modules.
    if (user.mustChangePassword && !allowPendingPasswordChange) {
      throw new ForbiddenException({
        code: 'PASSWORD_CHANGE_REQUIRED',
        message: 'Wajib mengganti password awal sebelum mengakses aplikasi',
      });
    }

    request.user = {
      id: user.id,
      sessionId: session.id,
      loginId: user.loginId,
      userType: user.userType,
      fullName: user.fullName,
      mustChangePassword: user.mustChangePassword,
    };

    return true;
  }
}
