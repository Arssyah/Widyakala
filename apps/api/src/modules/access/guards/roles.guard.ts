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
import { REQUIRE_ROLES_KEY } from '../decorators/require-roles.decorator.js';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly accessService: AccessService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      REQUIRE_ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: AuthenticatedUser }>();
    if (!request.user) {
      throw new ForbiddenException('Pengguna tidak terautentikasi');
    }

    const userRoles = await this.accessService.getUserRoleCodes(request.user.id);
    const hasRole = requiredRoles.some((code) => userRoles.includes(code));

    if (!hasRole) {
      throw new ForbiddenException('Peran tidak memiliki izin untuk aksi ini');
    }

    return true;
  }
}
