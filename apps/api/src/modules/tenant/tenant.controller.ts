import { createReadStream, existsSync } from 'node:fs';
import path from 'node:path';
import {
  Controller,
  Get,
  Header,
  NotFoundException,
  Res,
  StreamableFile,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SkipThrottle } from '@nestjs/throttler';
import type { Response } from 'express';
import type { TenantConfig } from '../../config/tenant.config.js';

export interface PublicTenantView {
  code: string;
  name: string;
  levelCode: string;
  primaryColor: string;
  logoUrl: string | null;
}

const MIME_BY_EXT: Record<string, string> = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

@SkipThrottle()
@Controller('tenant')
export class TenantController {
  constructor(private readonly configService: ConfigService) {}

  private getTenantConfig(): TenantConfig {
    const config = this.configService.get<TenantConfig>('tenant');
    if (!config) {
      throw new Error('Tenant configuration is missing');
    }
    return config;
  }

  @Get()
  getPublicTenant(): PublicTenantView {
    const tenant = this.getTenantConfig();
    return {
      code: tenant.code,
      name: tenant.name,
      levelCode: tenant.levelCode,
      primaryColor: tenant.primaryColor,
      logoUrl: tenant.logoFilePath ? '/api/v1/tenant/logo' : null,
    };
  }

  @Get('logo')
  @Header('Cache-Control', 'public, max-age=300')
  getLogo(@Res({ passthrough: true }) response: Response): StreamableFile {
    const tenant = this.getTenantConfig();
    if (!tenant.logoFilePath || !existsSync(tenant.logoFilePath)) {
      throw new NotFoundException('Logo sekolah belum dikonfigurasi');
    }

    const ext = path.extname(tenant.logoFilePath).toLowerCase();
    const contentType = MIME_BY_EXT[ext] ?? 'application/octet-stream';
    response.setHeader('Content-Type', contentType);
    return new StreamableFile(createReadStream(tenant.logoFilePath));
  }
}
