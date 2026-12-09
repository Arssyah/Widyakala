import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { AuthenticatedUser } from '../../auth/auth.types.js';
import { AccessService } from '../access.service.js';
import { REQUIRE_APP_KEY } from '../decorators/require-app.decorator.js';

@Injectable()
export class AppAccessGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly accessService: AccessService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredApp = this.reflector.getAllAndOverride<string>(
      REQUIRE_APP_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredApp) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: AuthenticatedUser }>();
    if (!request.user) {
      throw new ForbiddenException('Pengguna tidak terautentikasi');
    }

    const allowed = await this.accessService.canUserAccessApp(
      request.user.id,
      requiredApp,
    );

    if (!allowed) {
      throw new ForbiddenException({
        code: 'APP_ACCESS_DENIED',
        message: 'Anda tidak memiliki akses ke aplikasi ini',
      });
    }

    return true;
  }
}
