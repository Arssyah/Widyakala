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
  UseGuards,
} from '@nestjs/common';
import { RequireApp } from '../access/decorators/require-app.decorator.js';
import { RequireRoles } from '../access/decorators/require-roles.decorator.js';
import { AppAccessGuard } from '../access/guards/app-access.guard.js';
import { RolesGuard } from '../access/guards/roles.guard.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import {
  FinalizeClassReportsDto,
  SaveGradesDto,
  SaveHomeroomNoteDto,
  SetPeriodLockDto,
  UpsertKkmDto,
} from './dto/report-card.dto.js';
import type { ReportPeriod } from './entities/grading-period.entity.js';
import type {
  ReportCardSnapshot,
  ReportCardStatus,
} from './entities/report-card.entity.js';
import {
  type GradeSheetView,
  ReportCardGradingService,
  type SubjectKkmView,
} from './report-card-grading.service.js';
import {
  type ClassReportSummaryRow,
  ReportCardService,
} from './report-card.service.js';

@Controller('report-card')
@UseGuards(JwtAuthGuard, RolesGuard, AppAccessGuard)
@RequireApp('report-card')
export class ReportCardController {
  constructor(
    private readonly gradingService: ReportCardGradingService,
    private readonly reportCardService: ReportCardService,
  ) {}

  private parsePeriod(raw?: string): ReportPeriod {
    if (raw === 'mid' || raw === 'final') return raw;
    throw new BadRequestException('Periode harus mid atau final');
  }

  @Get('kkm')
  @RequireRoles('admin', 'guru', 'wali_kelas', 'kepala_sekolah')
  async listKkm(
    @Query('academicYearId', ParseUUIDPipe) academicYearId: string,
    @Query('gradeNumber') gradeNumberRaw?: string,
  ): Promise<{ items: SubjectKkmView[] }> {
    const gradeNumber = gradeNumberRaw
      ? Number.parseInt(gradeNumberRaw, 10)
      : undefined;
    const items = await this.gradingService.listKkm(academicYearId, gradeNumber);
    return { items };
  }

  @Put('kkm')
  @RequireRoles('admin', 'guru', 'wali_kelas')
  async upsertKkm(
    @Body() dto: UpsertKkmDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ item: SubjectKkmView }> {
    const item = await this.gradingService.upsertKkm(dto, actor.id);
    return { item };
  }

  @Get('period-lock')
  @RequireRoles('admin', 'guru', 'wali_kelas', 'kepala_sekolah')
  async getPeriodLock(
    @Query('semesterId', ParseUUIDPipe) semesterId: string,
    @Query('period') periodRaw: string,
  ) {
    return this.gradingService.getPeriodStatus(
      semesterId,
      this.parsePeriod(periodRaw),
    );
  }

  @Put('period-lock')
  @RequireRoles('admin')
  async setPeriodLock(
    @Body() dto: SetPeriodLockDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.gradingService.setPeriodLock(dto, actor.id);
  }

  @Get('grades')
  @RequireRoles('admin', 'guru', 'wali_kelas', 'kepala_sekolah')
  async getGradeSheet(
    @Query('semesterId', ParseUUIDPipe) semesterId: string,
    @Query('classSubjectId', ParseUUIDPipe) classSubjectId: string,
    @Query('period') periodRaw: string,
  ): Promise<GradeSheetView> {
    return this.gradingService.getGradeSheet(
      semesterId,
      classSubjectId,
      this.parsePeriod(periodRaw),
    );
  }

  @Put('grades')
  @RequireRoles('admin', 'guru', 'wali_kelas')
  async saveGrades(
    @Body() dto: SaveGradesDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ savedCount: number }> {
    return this.gradingService.saveGrades(dto, actor.id);
  }

  @Get('class/:classId')
  @RequireRoles('admin', 'guru', 'wali_kelas', 'kepala_sekolah')
  async listClassReports(
    @Param('classId', ParseUUIDPipe) classId: string,
    @Query('semesterId', ParseUUIDPipe) semesterId: string,
    @Query('period') periodRaw: string,
  ): Promise<{ rows: ClassReportSummaryRow[]; showRanking: boolean }> {
    return this.reportCardService.listClassReportCards(
      semesterId,
      classId,
      this.parsePeriod(periodRaw),
    );
  }

  @Put('homeroom-note')
  @RequireRoles('admin', 'wali_kelas')
  async saveHomeroomNote(
    @Body() dto: SaveHomeroomNoteDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ ok: true }> {
    return this.reportCardService.saveHomeroomNote(dto, actor.id);
  }

  @Post('finalize')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('admin', 'wali_kelas')
  async finalizeClass(
    @Body() dto: FinalizeClassReportsDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ finalizedCount: number }> {
    return this.reportCardService.finalizeClassReportCards(dto, actor.id);
  }

  @Get('student/:studentId')
  async getStudentReport(
    @Param('studentId', ParseUUIDPipe) studentId: string,
    @Query('semesterId', ParseUUIDPipe) semesterId: string,
    @Query('period') periodRaw: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ status: ReportCardStatus; snapshot: ReportCardSnapshot }> {
    return this.reportCardService.getStudentReportCard(
      semesterId,
      studentId,
      this.parsePeriod(periodRaw),
      actor,
    );
  }
}
