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
  AcademicEnrollmentsService,
  type ClassRosterItem,
} from './academic-enrollments.service.js';
import {
  AcademicGuardiansService,
  type GuardianDirectoryItem,
} from './academic-guardians.service.js';
import {
  AcademicPeopleService,
  type StudentDirectoryItem,
  type TeacherDirectoryItem,
} from './academic-people.service.js';
import { BulkEnrollClassStudentsDto } from './dto/bulk-enroll-class-students.dto.js';
import { CreateGuardianDto } from './dto/create-guardian.dto.js';
import { CreateStudentDto } from './dto/create-student.dto.js';
import { CreateTeacherDto } from './dto/create-teacher.dto.js';
import { EnrollClassStudentDto } from './dto/enroll-class-student.dto.js';
import { LinkStudentGuardianDto } from './dto/link-student-guardian.dto.js';
import { UpdateGuardianDto } from './dto/update-guardian.dto.js';
import { UpdateStudentDto } from './dto/update-student.dto.js';
import { UpdateTeacherDto } from './dto/update-teacher.dto.js';

@Controller('academic')
@UseGuards(JwtAuthGuard, RolesGuard, AppAccessGuard)
@RequireApp('academic')
export class AcademicPeopleController {
  constructor(
    private readonly peopleService: AcademicPeopleService,
    private readonly guardiansService: AcademicGuardiansService,
    private readonly enrollmentsService: AcademicEnrollmentsService,
  ) {}

  @Get('students')
  async listStudents(): Promise<{ students: StudentDirectoryItem[] }> {
    const students = await this.peopleService.listStudents();
    return { students };
  }

  @Post('students')
  @RequireRoles('admin')
  async createStudent(
    @Body() dto: CreateStudentDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ student: StudentDirectoryItem; temporaryPassword: string }> {
    return this.peopleService.createStudent(dto, actor.id);
  }

  @Patch('students/:id')
  @RequireRoles('admin')
  async updateStudent(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateStudentDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ student: StudentDirectoryItem }> {
    const student = await this.peopleService.updateStudent(id, dto, actor.id);
    return { student };
  }

  @Get('teachers-directory')
  async listTeachersDirectory(): Promise<{ teachers: TeacherDirectoryItem[] }> {
    const teachers = await this.peopleService.listTeachersDirectory();
    return { teachers };
  }

  @Post('teachers')
  @RequireRoles('admin')
  async createTeacher(
    @Body() dto: CreateTeacherDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ teacher: TeacherDirectoryItem; temporaryPassword: string }> {
    return this.peopleService.createTeacher(dto, actor.id);
  }

  @Patch('teachers/:id')
  @RequireRoles('admin')
  async updateTeacher(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTeacherDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ teacher: TeacherDirectoryItem }> {
    const teacher = await this.peopleService.updateTeacher(id, dto, actor.id);
    return { teacher };
  }

  @Get('guardians')
  async listGuardians(): Promise<{ guardians: GuardianDirectoryItem[] }> {
    const guardians = await this.guardiansService.listGuardians();
    return { guardians };
  }

  @Post('guardians')
  @RequireRoles('admin')
  async createGuardian(
    @Body() dto: CreateGuardianDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ guardian: GuardianDirectoryItem; temporaryPassword: string }> {
    return this.guardiansService.createGuardian(dto, actor.id);
  }

  @Patch('guardians/:id')
  @RequireRoles('admin')
  async updateGuardian(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateGuardianDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ guardian: GuardianDirectoryItem }> {
    const guardian = await this.guardiansService.updateGuardian(id, dto, actor.id);
    return { guardian };
  }

  @Post('guardians/:id/reset-card')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('admin')
  async resetGuardianCard(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ guardian: GuardianDirectoryItem; temporaryPassword: string }> {
    return this.guardiansService.resetGuardianCardPassword(id, actor.id);
  }

  @Post('student-guardians')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('admin')
  async linkStudentGuardian(
    @Body() dto: LinkStudentGuardianDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ ok: true }> {
    return this.guardiansService.linkStudentGuardian(dto, actor.id);
  }

  @Delete('student-guardians/:studentId/:guardianId')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('admin')
  async unlinkStudentGuardian(
    @Param('studentId', ParseUUIDPipe) studentId: string,
    @Param('guardianId', ParseUUIDPipe) guardianId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ ok: true }> {
    return this.guardiansService.unlinkStudentGuardian(
      studentId,
      guardianId,
      actor.id,
    );
  }

  @Get('classes/:id/students')
  async listClassStudents(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ students: ClassRosterItem[] }> {
    const students = await this.enrollmentsService.listClassStudents(id);
    return { students };
  }

  @Post('classes/:id/students')
  @RequireRoles('admin')
  async enrollStudent(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: EnrollClassStudentDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ student: ClassRosterItem }> {
    const student = await this.enrollmentsService.enrollStudent(
      id,
      dto,
      actor.id,
    );
    return { student };
  }

  @Post('classes/:id/students/bulk')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('admin')
  async bulkEnrollClassStudents(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: BulkEnrollClassStudentsDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ enrolledCount: number }> {
    return this.enrollmentsService.bulkEnrollStudents(id, dto, actor.id);
  }

  @Delete('classes/:id/students/:studentId')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('admin')
  async removeStudentFromClass(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('studentId', ParseUUIDPipe) studentId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ ok: true }> {
    await this.enrollmentsService.removeStudentFromClass(
      id,
      studentId,
      actor.id,
    );
    return { ok: true };
  }
}
