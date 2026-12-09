import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Put,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import {
  AccessService,
  type RoleWithAppsView,
  type UserAppAccessView,
} from './access.service.js';
import { RequireApp } from './decorators/require-app.decorator.js';
import { RequireRoles } from './decorators/require-roles.decorator.js';
import { SetRoleAppsDto } from './dto/set-role-apps.dto.js';
import { SetUserAppOverridesDto } from './dto/set-user-app-overrides.dto.js';
import { SetUserRolesDto } from './dto/set-user-roles.dto.js';
import type { AppItem } from './entities/app.entity.js';
import { AppAccessGuard } from './guards/app-access.guard.js';
import { RolesGuard } from './guards/roles.guard.js';

@Controller('access')
export class AccessController {
  constructor(private readonly accessService: AccessService) {}

  @Get('my-apps')
  @UseGuards(JwtAuthGuard)
  async getMyApps(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<{ apps: UserAppAccessView[]; roles: string[] }> {
    const [apps, roles] = await Promise.all([
      this.accessService.getUserApps(user.id),
      this.accessService.getUserRoleCodes(user.id),
    ]);
    return { apps, roles };
  }

  @Get('roles')
  @UseGuards(JwtAuthGuard, RolesGuard, AppAccessGuard)
  @RequireRoles('admin')
  @RequireApp('admin-users')
  async listRoles(): Promise<{ roles: RoleWithAppsView[] }> {
    const roles = await this.accessService.listRoles();
    return { roles };
  }

  @Get('apps')
  @UseGuards(JwtAuthGuard, RolesGuard, AppAccessGuard)
  @RequireRoles('admin')
  @RequireApp('admin-users')
  async listApps(): Promise<{ apps: AppItem[] }> {
    const apps = await this.accessService.listApps();
    return { apps };
  }

  @Put('roles/:roleId/apps')
  @UseGuards(JwtAuthGuard, RolesGuard, AppAccessGuard)
  @RequireRoles('admin')
  @RequireApp('admin-users')
  async setRoleApps(
    @Param('roleId', ParseUUIDPipe) roleId: string,
    @Body() dto: SetRoleAppsDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ roleId: string; appIds: string[] }> {
    return this.accessService.setRoleApps(roleId, dto.appIds, actor.id);
  }

  @Put('users/:userId/roles')
  @UseGuards(JwtAuthGuard, RolesGuard, AppAccessGuard)
  @RequireRoles('admin')
  @RequireApp('admin-users')
  async setUserRoles(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: SetUserRolesDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ userId: string; roleIds: string[] }> {
    return this.accessService.setUserRoles(userId, dto.roleIds, actor.id);
  }

  @Get('users/:userId/apps')
  @UseGuards(JwtAuthGuard, RolesGuard, AppAccessGuard)
  @RequireRoles('admin')
  @RequireApp('admin-users')
  async getUserAppOverrides(
    @Param('userId', ParseUUIDPipe) userId: string,
  ): Promise<{ overrides: Array<{ appId: string; isAllowed: boolean }> }> {
    const overrides = await this.accessService.getUserAppOverrides(userId);
    return { overrides };
  }

  @Put('users/:userId/apps')
  @UseGuards(JwtAuthGuard, RolesGuard, AppAccessGuard)
  @RequireRoles('admin')
  @RequireApp('admin-users')
  async setUserAppOverrides(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: SetUserAppOverridesDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.accessService.setUserAppOverrides(userId, dto.overrides, actor.id);
  }
}
