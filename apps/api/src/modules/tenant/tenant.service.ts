import {
  existsSync,
  readFileSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { TenantConfig } from '../../config/tenant.config.js';
import { AuditService } from '../audit/audit.service.js';
import type { UpdateTenantDto } from './dto/update-tenant.dto.js';

export interface PublicTenantView {
  code: string;
  name: string;
  levelCode: string;
  primaryColor: string;
  logoUrl: string | null;
}

export interface UploadedLogoFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

const MAX_LOGO_BYTES = 2 * 1024 * 1024;

const EXT_BY_MIME: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/svg+xml': '.svg',
};

const MIME_BY_EXT: Record<string, string> = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

const UNSAFE_SVG_PATTERN =
  /<\s*script\b|javascript\s*:|\bon[a-z]+\s*=|<\s*foreignobject\b/i;

@Injectable()
export class TenantService {
  private tenant: TenantConfig;
  private logoVersion: number;

  constructor(
    private readonly configService: ConfigService,
    private readonly auditService: AuditService,
  ) {
    const initial = this.configService.get<TenantConfig>('tenant');
    if (!initial) {
      throw new Error('Tenant configuration is missing');
    }
    this.tenant = { ...initial };
    this.logoVersion = this.readLogoMtime(initial.logoFilePath);
  }

  private readLogoMtime(filePath: string | null): number {
    if (!filePath || !existsSync(filePath)) {
      return Date.now();
    }
    return Math.floor(statSync(filePath).mtimeMs);
  }

  private getTenantJsonPath(): string {
    return path.join(this.tenant.tenantDir, 'tenant.json');
  }

  private writeTenantJsonPatch(patch: Record<string, unknown>): void {
    const jsonPath = this.getTenantJsonPath();
    try {
      const current = JSON.parse(readFileSync(jsonPath, 'utf8')) as Record<
        string,
        unknown
      >;
      const updated = { ...current, ...patch };
      writeFileSync(jsonPath, `${JSON.stringify(updated, null, 2)}\n`, 'utf8');
    } catch {
      throw new InternalServerErrorException(
        'Gagal menyimpan perubahan konfigurasi sekolah.',
      );
    }
  }

  getPublicTenant(): PublicTenantView {
    return {
      code: this.tenant.code,
      name: this.tenant.name,
      levelCode: this.tenant.levelCode,
      primaryColor: this.tenant.primaryColor,
      logoUrl: this.tenant.logoFilePath
        ? `/api/v1/tenant/logo?v=${this.logoVersion}`
        : null,
    };
  }

  getLogoFile(): { filePath: string; contentType: string; isSvg: boolean } | null {
    const filePath = this.tenant.logoFilePath;
    if (!filePath || !existsSync(filePath)) {
      return null;
    }
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_BY_EXT[ext] ?? 'application/octet-stream';
    return { filePath, contentType, isSvg: ext === '.svg' };
  }

  async updateIdentity(
    dto: UpdateTenantDto,
    actorUserId: string,
  ): Promise<PublicTenantView> {
    const nextName = dto.name.trim();
    if (!nextName) {
      throw new BadRequestException('Nama sekolah wajib diisi');
    }

    const nextLevelCode = dto.levelCode
      ? dto.levelCode.trim().toUpperCase()
      : this.tenant.levelCode;
    const previousName = this.tenant.name;
    const previousLevelCode = this.tenant.levelCode;

    this.writeTenantJsonPatch({ name: nextName, levelCode: nextLevelCode });
    this.tenant = {
      ...this.tenant,
      name: nextName,
      levelCode: nextLevelCode,
    };

    await this.auditService.record({
      actorUserId,
      action: 'tenant.identity_updated',
      entity: 'tenant',
      entityId: this.tenant.code,
      meta: {
        previousName,
        nextName,
        previousLevelCode,
        nextLevelCode,
      },
    });

    return this.getPublicTenant();
  }

  async updateLogo(
    file: UploadedLogoFile | undefined,
    actorUserId: string,
  ): Promise<PublicTenantView> {
    if (!file || !file.buffer || file.size === 0) {
      throw new BadRequestException('File logo wajib dipilih');
    }
    if (file.size > MAX_LOGO_BYTES) {
      throw new BadRequestException('Ukuran logo maksimal 2 MB');
    }

    const ext = EXT_BY_MIME[file.mimetype];
    if (!ext) {
      throw new BadRequestException(
        'Format logo harus PNG, JPG, WebP, atau SVG',
      );
    }

    if (ext === '.svg') {
      const svgText = file.buffer.toString('utf8');
      if (!svgText.includes('<svg') || UNSAFE_SVG_PATTERN.test(svgText)) {
        throw new BadRequestException(
          'File SVG tidak valid atau mengandung elemen yang tidak diizinkan',
        );
      }
    }

    const nextFileName = `logo${ext}`;
    const nextFilePath = path.join(this.tenant.tenantDir, nextFileName);
    const previousFilePath = this.tenant.logoFilePath;

    try {
      writeFileSync(nextFilePath, file.buffer);
      this.writeTenantJsonPatch({ logoFile: nextFileName });

      if (
        previousFilePath &&
        path.resolve(previousFilePath) !== path.resolve(nextFilePath) &&
        existsSync(previousFilePath)
      ) {
        unlinkSync(previousFilePath);
      }
    } catch (error) {
      if (error instanceof InternalServerErrorException) {
        throw error;
      }
      throw new InternalServerErrorException('Gagal menyimpan file logo sekolah.');
    }

    this.tenant = { ...this.tenant, logoFilePath: nextFilePath };
    this.logoVersion = Date.now();

    await this.auditService.record({
      actorUserId,
      action: 'tenant.logo_updated',
      entity: 'tenant',
      entityId: this.tenant.code,
      meta: { logoFile: nextFileName, size: file.size, mimetype: file.mimetype },
    });

    return this.getPublicTenant();
  }
}
