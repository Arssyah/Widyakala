import { createReadStream } from 'node:fs';
import {
  Body,
  Controller,
  Get,
  Header,
  NotFoundException,
  Patch,
  Post,
  Res,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { SkipThrottle } from '@nestjs/throttler';
import type { Response } from 'express';
import { RequireRoles } from '../access/decorators/require-roles.decorator.js';
import { RolesGuard } from '../access/guards/roles.guard.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { UpdateTenantDto } from './dto/update-tenant.dto.js';
import {
  type PublicTenantView,
  TenantService,
  type UploadedLogoFile,
} from './tenant.service.js';

@SkipThrottle()
@Controller('tenant')
export class TenantController {
  constructor(private readonly tenantService: TenantService) {}

  @Get()
  getPublicTenant(): PublicTenantView {
    return this.tenantService.getPublicTenant();
  }

  @Get('logo')
  @Header('Cache-Control', 'public, max-age=300')
  getLogo(@Res({ passthrough: true }) response: Response): StreamableFile {
    const logo = this.tenantService.getLogoFile();
    if (!logo) {
      throw new NotFoundException('Logo sekolah belum dikonfigurasi');
    }

    response.setHeader('Content-Type', logo.contentType);
    response.setHeader('X-Content-Type-Options', 'nosniff');
    if (logo.isSvg) {
      response.setHeader(
        'Content-Security-Policy',
        "default-src 'none'; sandbox",
      );
    }
    return new StreamableFile(createReadStream(logo.filePath));
  }

  @Patch()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @RequireRoles('admin')
  async updateIdentity(
    @Body() dto: UpdateTenantDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<PublicTenantView> {
    return this.tenantService.updateIdentity(dto, actor.id);
  }

  @Post('logo')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @RequireRoles('admin')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 2 * 1024 * 1024 },
    }),
  )
  async uploadLogo(
    @UploadedFile() file: UploadedLogoFile | undefined,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<PublicTenantView> {
    return this.tenantService.updateLogo(file, actor.id);
  }
}
