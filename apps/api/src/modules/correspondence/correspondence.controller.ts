import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Res,
  StreamableFile,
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
  ARCHIVE_MAX_BYTES,
  type UploadedArchiveFile,
} from './archive-storage.util.js';
import { CorrespondenceService } from './correspondence.service.js';
import {
  CreateArchiveDto,
  CreateLetterDto,
  CreateLetterTemplateDto,
  DecideLetterDto,
} from './dto/correspondence.dto.js';
import type { DocumentArchive } from './entities/document-archive.entity.js';
import type { LetterTemplate } from './entities/letter-template.entity.js';
import type { Letter } from './entities/letter.entity.js';

@Controller('correspondence')
@UseGuards(JwtAuthGuard, RolesGuard, AppAccessGuard)
@RequireApp('correspondence')
export class CorrespondenceController {
  constructor(private readonly service: CorrespondenceService) {}

  @Get('templates')
  @RequireRoles('admin', 'staff', 'kepala_sekolah')
  async listTemplates(): Promise<{ templates: LetterTemplate[] }> {
    const templates = await this.service.listTemplates();
    return { templates };
  }

  @Post('templates')
  @RequireRoles('admin', 'staff', 'kepala_sekolah')
  async createTemplate(
    @Body() dto: CreateLetterTemplateDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ template: LetterTemplate }> {
    const template = await this.service.createTemplate(dto, actor.id);
    return { template };
  }

  @Delete('templates/:id')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('admin', 'staff')
  async deleteTemplate(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ ok: true }> {
    await this.service.deleteTemplate(id, actor.id);
    return { ok: true };
  }

  @Get('letters')
  @RequireRoles('admin', 'staff', 'kepala_sekolah')
  async listLetters(): Promise<{ letters: Letter[] }> {
    const letters = await this.service.listLetters();
    return { letters };
  }

  @Post('letters')
  @RequireRoles('admin', 'staff', 'kepala_sekolah')
  async createLetter(
    @Body() dto: CreateLetterDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ letter: Letter }> {
    const letter = await this.service.createLetter(dto, actor.id);
    return { letter };
  }

  @Post('letters/:id/submit')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('admin', 'staff')
  async submitLetter(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ letter: Letter }> {
    const letter = await this.service.submitForApproval(id, actor.id);
    return { letter };
  }

  @Post('letters/:id/decide')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('admin', 'kepala_sekolah')
  async decideLetter(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DecideLetterDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ letter: Letter }> {
    const letter = await this.service.decideLetter(id, dto, actor.id);
    return { letter };
  }

  @Get('archives')
  @RequireRoles('admin', 'staff', 'kepala_sekolah')
  async listArchives(): Promise<{ archives: DocumentArchive[] }> {
    const archives = await this.service.listArchives();
    return { archives };
  }

  @Post('archives')
  @RequireRoles('admin', 'staff', 'kepala_sekolah')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: ARCHIVE_MAX_BYTES },
    }),
  )
  async uploadArchive(
    @Body() dto: CreateArchiveDto,
    @UploadedFile() file: UploadedArchiveFile | undefined,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ archive: DocumentArchive }> {
    const archive = await this.service.uploadArchive(dto, file, actor.id);
    return { archive };
  }

  @Get('archives/:id/file')
  @RequireRoles('admin', 'staff', 'kepala_sekolah')
  async downloadArchive(
    @Param('id', ParseUUIDPipe) id: string,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile> {
    const resolved = await this.service.resolveArchiveDownload(id);
    response.setHeader('Content-Type', resolved.mimeType);
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader(
      'Content-Disposition',
      `inline; filename="${encodeURIComponent(resolved.originalFilename)}"`,
    );
    return new StreamableFile(resolved.stream);
  }

  @Delete('archives/:id')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('admin')
  async deleteArchive(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ ok: true }> {
    await this.service.deleteArchive(id, actor.id);
    return { ok: true };
  }
}
