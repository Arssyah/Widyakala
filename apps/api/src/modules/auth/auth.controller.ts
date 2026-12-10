import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import type { CookieOptions, Request, Response } from 'express';
import type { AuthConfig } from '../../config/auth.config.js';
import { AuthService } from './auth.service.js';
import {
  ACCESS_TOKEN_COOKIE,
  type AuthenticatedUser,
  type PublicUserView,
  REFRESH_TOKEN_COOKIE,
  type RequestMetadata,
} from './auth.types.js';
import { AllowPendingPasswordChange } from './decorators/allow-pending-password-change.decorator.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  private getAuthConfig(): AuthConfig {
    const config = this.configService.get<AuthConfig>('auth');
    if (!config) {
      throw new Error('Auth configuration is missing');
    }
    return config;
  }

  private extractRequestMeta(request: Request): RequestMetadata {
    const userAgentHeader = request.headers['user-agent'];
    return {
      ip: request.ip ?? null,
      userAgent: typeof userAgentHeader === 'string' ? userAgentHeader : null,
    };
  }

  private accessCookieOptions(authConfig: AuthConfig): CookieOptions {
    return {
      httpOnly: true,
      secure: authConfig.cookieSecure,
      sameSite: 'lax',
      // Use `/` so the browser sends the httpOnly cookie on Nuxt SSR page refreshes.
      path: '/',
      maxAge: authConfig.jwtAccessTtlSeconds * 1000,
    };
  }

  private refreshCookieOptions(authConfig: AuthConfig): CookieOptions {
    return {
      httpOnly: true,
      secure: authConfig.cookieSecure,
      sameSite: 'lax',
      path: '/api/v1/auth',
      maxAge: authConfig.refreshTtlDays * 24 * 60 * 60 * 1000,
    };
  }

  private setAuthCookies(
    response: Response,
    accessToken: string,
    refreshToken: string,
  ): void {
    const authConfig = this.getAuthConfig();
    response.cookie(
      ACCESS_TOKEN_COOKIE,
      accessToken,
      this.accessCookieOptions(authConfig),
    );
    response.cookie(
      REFRESH_TOKEN_COOKIE,
      refreshToken,
      this.refreshCookieOptions(authConfig),
    );
  }

  private clearAuthCookies(response: Response): void {
    const authConfig = this.getAuthConfig();
    response.clearCookie(ACCESS_TOKEN_COOKIE, {
      httpOnly: true,
      secure: authConfig.cookieSecure,
      sameSite: 'lax',
      path: '/',
    });
    response.clearCookie(ACCESS_TOKEN_COOKIE, {
      httpOnly: true,
      secure: authConfig.cookieSecure,
      sameSite: 'lax',
      path: '/api/v1',
    });
    response.clearCookie(REFRESH_TOKEN_COOKIE, {
      httpOnly: true,
      secure: authConfig.cookieSecure,
      sameSite: 'lax',
      path: '/api/v1/auth',
    });
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async login(
    @Body() dto: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ user: PublicUserView }> {
    const result = await this.authService.login(
      dto,
      this.extractRequestMeta(request),
    );
    this.setAuthCookies(response, result.accessToken, result.refreshToken);
    return { user: result.user };
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ user: PublicUserView }> {
    const cookies = request.cookies as Record<string, string | undefined> | undefined;
    const rawRefreshToken = cookies?.[REFRESH_TOKEN_COOKIE];
    try {
      const result = await this.authService.refresh(
        rawRefreshToken,
        this.extractRequestMeta(request),
      );
      this.setAuthCookies(response, result.accessToken, result.refreshToken);
      return { user: result.user };
    } catch (error) {
      this.clearAuthCookies(response);
      throw error;
    }
  }

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @AllowPendingPasswordChange()
  async changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ChangePasswordDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ user: PublicUserView }> {
    const result = await this.authService.changePassword(
      user,
      dto,
      this.extractRequestMeta(request),
    );
    this.setAuthCookies(response, result.accessToken, result.refreshToken);
    return { user: result.user };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @AllowPendingPasswordChange()
  async logout(
    @CurrentUser() user: AuthenticatedUser,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ message: string }> {
    await this.authService.logout(
      user.sessionId,
      user.id,
      this.extractRequestMeta(request),
    );
    this.clearAuthCookies(response);
    return { message: 'Logout berhasil' };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @AllowPendingPasswordChange()
  async me(@CurrentUser() user: AuthenticatedUser): Promise<{ user: PublicUserView }> {
    const profile = await this.authService.getProfile(user.id);
    return { user: profile };
  }

  @Get('session-check')
  @UseGuards(JwtAuthGuard)
  sessionCheck(@CurrentUser() user: AuthenticatedUser): { ok: true; userId: string } {
    return { ok: true, userId: user.id };
  }
}
