import { createReadStream } from 'node:fs';
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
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
  AttendanceService,
  type ClassAttendanceSummaryRow,
  type ClassDailyAttendanceRow,
  type ExcuseFileView,
  type ExcuseQueueItem,
  type UploadedExcuseFile,
} from './attendance.service.js';
import { RecordClassAttendanceDto } from './dto/record-class-attendance.dto.js';
import { VerifyExcuseDto } from './dto/verify-excuse.dto.js';

@Controller('attendance')
@UseGuards(JwtAuthGuard, RolesGuard, AppAccessGuard)
@RequireApp('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Get('class/:classId')
  @RequireRoles('admin', 'guru', 'wali_kelas', 'kepala_sekolah')
  async getClassDaily(
    @Param('classId', ParseUUIDPipe) classId: string,
    @Query('date') date?: string,
  ): Promise<{ date: string; rows: ClassDailyAttendanceRow[] }> {
    const targetDate = date?.trim() || new Date().toISOString().slice(0, 10);
    const rows = await this.attendanceService.getClassAttendance(
      classId,
      targetDate,
    );
    return { date: targetDate, rows };
  }

  @Put('class')
  @RequireRoles('admin', 'guru', 'wali_kelas')
  async saveClassDaily(
    @Body() dto: RecordClassAttendanceDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ savedCount: number }> {
    return this.attendanceService.saveClassAttendance(dto, actor.id);
  }

  @Get('excuses')
  async listExcuses(
    @CurrentUser() actor: AuthenticatedUser,
    @Query('classId') classId?: string,
  ): Promise<{ items: ExcuseQueueItem[] }> {
    const items = await this.attendanceService.listExcuses(actor, classId);
    return { items };
  }

  @Post('records/:recordId/excuse-file')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async uploadExcuse(
    @Param('recordId', ParseUUIDPipe) recordId: string,
    @UploadedFile() file: UploadedExcuseFile | undefined,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ file: ExcuseFileView }> {
    const saved = await this.attendanceService.uploadExcuseFile(
      recordId,
      file,
      actor,
    );
    return { file: saved };
  }

  @Post('records/:recordId/verify')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('admin', 'guru', 'wali_kelas')
  async verifyExcuse(
    @Param('recordId', ParseUUIDPipe) recordId: string,
    @Body() dto: VerifyExcuseDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ ok: true }> {
    return this.attendanceService.verifyExcuse(recordId, dto, actor.id);
  }

  @Get('excuse-files/:fileId')
  async downloadExcuseFile(
    @Param('fileId', ParseUUIDPipe) fileId: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile> {
    const resolved = await this.attendanceService.resolveExcuseFileForDownload(
      fileId,
      actor,
    );
    response.setHeader('Content-Type', resolved.mimeType);
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader(
      'Content-Disposition',
      `inline; filename="${resolved.originalName.replaceAll('"', '')}"`,
    );
    return new StreamableFile(createReadStream(resolved.fullPath));
  }

  @Get('summary/:classId')
  @RequireRoles('admin', 'guru', 'wali_kelas', 'kepala_sekolah')
  async getClassSummary(
    @Param('classId', ParseUUIDPipe) classId: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ): Promise<{ from: string; to: string; rows: ClassAttendanceSummaryRow[] }> {
    const today = new Date().toISOString().slice(0, 10);
    const monthStart = `${today.slice(0, 7)}-01`;
    const fromDate = from?.trim() || monthStart;
    const toDate = to?.trim() || today;
    if (fromDate > toDate) {
      throw new BadRequestException('Tanggal awal tidak boleh melebihi tanggal akhir');
    }
    const rows = await this.attendanceService.getClassSummary(
      classId,
      fromDate,
      toDate,
    );
    return { from: fromDate, to: toDate, rows };
  }
}
