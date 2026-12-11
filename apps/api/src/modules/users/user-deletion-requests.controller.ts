import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { RequireRoles } from '../access/decorators/require-roles.decorator.js';
import { RolesGuard } from '../access/guards/roles.guard.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import {
  CreateDeletionRequestDto,
  DecideDeletionRequestDto,
} from './dto/deletion-request.dto.js';
import {
  type DeletionRequestView,
  UserDeletionRequestsService,
} from './user-deletion-requests.service.js';

@Controller('user-deletion-requests')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UserDeletionRequestsController {
  constructor(private readonly service: UserDeletionRequestsService) {}

  @Get()
  @RequireRoles('admin', 'kepala_sekolah')
  async listRequests(): Promise<{ requests: DeletionRequestView[] }> {
    const requests = await this.service.listRequests();
    return { requests };
  }

  @Post()
  @RequireRoles('admin')
  async createRequest(
    @Body() dto: CreateDeletionRequestDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ request: DeletionRequestView }> {
    const request = await this.service.createRequest(dto, actor.id);
    return { request };
  }

  @Post(':id/decide')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('kepala_sekolah')
  async decideRequest(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DecideDeletionRequestDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ request: DeletionRequestView }> {
    const request = await this.service.decideRequest(id, dto, actor.id);
    return { request };
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('admin')
  async cancelRequest(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ request: DeletionRequestView }> {
    const request = await this.service.cancelRequest(id, actor.id);
    return { request };
  }
}
