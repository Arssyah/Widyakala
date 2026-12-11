import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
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
  AcademicStructureService,
  type ClassSubjectView,
  type SchoolClassView,
  type TeacherOptionView,
} from './academic-structure.service.js';
import {
  AcademicYearsService,
  type AcademicYearView,
} from './academic-years.service.js';
import { CreateAcademicYearDto } from './dto/create-academic-year.dto.js';
import { CreateClassDto } from './dto/create-class.dto.js';
import { CreateSubjectDto } from './dto/create-subject.dto.js';
import { UpdateAcademicYearDto } from './dto/update-academic-year.dto.js';
import { UpdateClassDto } from './dto/update-class.dto.js';
import { UpdateSubjectDto } from './dto/update-subject.dto.js';
import { UpsertClassSubjectDto } from './dto/upsert-class-subject.dto.js';
import type { Subject } from './entities/subject.entity.js';

@Controller('academic')
@UseGuards(JwtAuthGuard, RolesGuard, AppAccessGuard)
@RequireApp('academic')
export class AcademicController {
  constructor(
    private readonly yearsService: AcademicYearsService,
    private readonly structureService: AcademicStructureService,
  ) {}

  @Get('years')
  async listYears(): Promise<{ years: AcademicYearView[] }> {
    const years = await this.yearsService.listAcademicYears();
    return { years };
  }

  @Post('years')
  @RequireRoles('admin')
  async createYear(
    @Body() dto: CreateAcademicYearDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ year: AcademicYearView }> {
    const year = await this.yearsService.createAcademicYear(dto, actor.id);
    return { year };
  }

  @Patch('years/:id')
  @RequireRoles('admin')
  async updateYear(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAcademicYearDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ year: AcademicYearView }> {
    const year = await this.yearsService.updateAcademicYear(id, dto, actor.id);
    return { year };
  }

  @Post('years/:id/activate')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('admin')
  async activateYear(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ ok: true }> {
    await this.yearsService.activateAcademicYear(id, actor.id);
    return { ok: true };
  }

  @Post('semesters/:id/activate')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('admin')
  async activateSemester(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ ok: true }> {
    await this.yearsService.activateSemester(id, actor.id);
    return { ok: true };
  }

  @Get('subjects')
  async listSubjects(
    @Query('levelCode') levelCode?: string,
  ): Promise<{ subjects: Subject[] }> {
    const subjects = await this.structureService.listSubjects(levelCode);
    return { subjects };
  }

  @Post('subjects')
  @RequireRoles('admin')
  async createSubject(
    @Body() dto: CreateSubjectDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ subject: Subject }> {
    const subject = await this.structureService.createSubject(dto, actor.id);
    return { subject };
  }

  @Patch('subjects/:id')
  @RequireRoles('admin')
  async updateSubject(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSubjectDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ subject: Subject }> {
    const subject = await this.structureService.updateSubject(id, dto, actor.id);
    return { subject };
  }

  @Delete('subjects/:id')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('admin')
  async deleteSubject(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ ok: true }> {
    await this.structureService.deleteSubject(id, actor.id);
    return { ok: true };
  }

  @Get('teachers')
  async listTeachers(): Promise<{ teachers: TeacherOptionView[] }> {
    const teachers = await this.structureService.listTeachers();
    return { teachers };
  }

  @Get('classes')
  async listClasses(
    @Query('academicYearId') academicYearId?: string,
  ): Promise<{ classes: SchoolClassView[] }> {
    const classes = await this.structureService.listClasses(academicYearId);
    return { classes };
  }

  @Post('classes')
  @RequireRoles('admin')
  async createClass(
    @Body() dto: CreateClassDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ schoolClass: SchoolClassView }> {
    const schoolClass = await this.structureService.createClass(dto, actor.id);
    return { schoolClass };
  }

  @Patch('classes/:id')
  @RequireRoles('admin')
  async updateClass(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateClassDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ schoolClass: SchoolClassView }> {
    const schoolClass = await this.structureService.updateClass(id, dto, actor.id);
    return { schoolClass };
  }

  @Get('classes/:id/subjects')
  async listClassSubjects(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ items: ClassSubjectView[] }> {
    const items = await this.structureService.listClassSubjects(id);
    return { items };
  }

  @Put('classes/:id/subjects')
  @RequireRoles('admin')
  async upsertClassSubject(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpsertClassSubjectDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ item: ClassSubjectView }> {
    const item = await this.structureService.upsertClassSubject(id, dto, actor.id);
    return { item };
  }

  @Delete('classes/:id/subjects/:classSubjectId')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('admin')
  async removeClassSubject(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('classSubjectId', ParseUUIDPipe) classSubjectId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ ok: true }> {
    await this.structureService.removeClassSubject(id, classSubjectId, actor.id);
    return { ok: true };
  }
}
