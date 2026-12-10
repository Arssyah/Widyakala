import {
  Controller,
  Get,
  Param,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { RequireApp } from '../access/decorators/require-app.decorator.js';
import { RequireRoles } from '../access/decorators/require-roles.decorator.js';
import { AppAccessGuard } from '../access/guards/app-access.guard.js';
import { RolesGuard } from '../access/guards/roles.guard.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import {
  type ImportBatchView,
  type ImportPreviewResult,
  type ImportedCredentialView,
  ImportsService,
  type UploadedCsvFile,
} from './imports.service.js';

@Controller('academic/imports')
@UseGuards(JwtAuthGuard, RolesGuard, AppAccessGuard)
@RequireApp('academic')
@RequireRoles('admin')
export class ImportsController {
  constructor(private readonly importsService: ImportsService) {}

  @Get('templates/:type')
  downloadTemplate(
    @Param('type') rawType: string,
    @Res() response: Response,
  ): void {
    const entityType = this.importsService.parseEntityType(rawType);
    const tpl = this.importsService.getTemplateCsv(entityType);
    response.setHeader('Content-Type', 'text/csv; charset=utf-8');
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="${tpl.fileName}"`,
    );
    response.send(tpl.content);
  }

  @Get('batches')
  async listBatches(): Promise<{ batches: ImportBatchView[] }> {
    const batches = await this.importsService.listBatches();
    return { batches };
  }

  @Post('preview/:type')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 2 * 1024 * 1024 },
    }),
  )
  async previewCsv(
    @Param('type') rawType: string,
    @UploadedFile() file: UploadedCsvFile | undefined,
  ): Promise<ImportPreviewResult> {
    const entityType = this.importsService.parseEntityType(rawType);
    return this.importsService.previewCsv(entityType, file);
  }

  @Post('commit/:type')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 2 * 1024 * 1024 },
    }),
  )
  async commitCsv(
    @Param('type') rawType: string,
    @UploadedFile() file: UploadedCsvFile | undefined,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ batch: ImportBatchView; credentials: ImportedCredentialView[] }> {
    const entityType = this.importsService.parseEntityType(rawType);
    return this.importsService.commitCsv(entityType, file, actor.id);
  }
}
