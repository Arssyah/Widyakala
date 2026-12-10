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
  CreateJobVacancyDto,
  ReviewPpdbDto,
  SubmitPpdbDto,
  UpdateSchoolProfileDto,
} from './dto/public-site.dto.js';
import type { JobVacancy } from './entities/job-vacancy.entity.js';
import type { PpdbApplication } from './entities/ppdb-application.entity.js';
import type { SchoolProfile } from './entities/school-profile.entity.js';
import {
  type PublicPpdbStatusView,
  PublicSiteService,
} from './public-site.service.js';

/**
 * Unauthenticated public endpoints for the school profile page, PPDB form,
 * single-code status check, and open job vacancies.
 */
@Controller('public')
export class PublicSitePublicController {
  constructor(private readonly service: PublicSiteService) {}

  @Get('site')
  async getPublicSite() {
    return this.service.getPublicBundle();
  }

  @Post('ppdb')
  async submitPpdb(
    @Body() dto: SubmitPpdbDto,
  ): Promise<{ application: PublicPpdbStatusView }> {
    const application = await this.service.submitPpdb(dto);
    return { application };
  }

  @Get('ppdb/status/:code')
  async lookupPpdbStatus(
    @Param('code') code: string,
  ): Promise<{ application: PublicPpdbStatusView }> {
    const application = await this.service.lookupPpdbStatus(code);
    return { application };
  }
}

/**
 * Authenticated management endpoints for editing school profile, reviewing PPDB,
 * and managing job vacancies.
 */
@Controller('public-site')
@UseGuards(JwtAuthGuard, RolesGuard, AppAccessGuard)
@RequireApp('public-site')
export class PublicSiteManageController {
  constructor(private readonly service: PublicSiteService) {}

  @Get('profile')
  @RequireRoles('admin', 'staff', 'kepala_sekolah')
  async getProfile(): Promise<{ profile: SchoolProfile }> {
    const profile = await this.service.getOrCreateProfile();
    return { profile };
  }

  @Put('profile')
  @RequireRoles('admin', 'staff', 'kepala_sekolah')
  async updateProfile(
    @Body() dto: UpdateSchoolProfileDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ profile: SchoolProfile }> {
    const profile = await this.service.updateProfile(dto, actor.id);
    return { profile };
  }

  @Get('ppdb')
  @RequireRoles('admin', 'staff', 'kepala_sekolah')
  async listPpdb(): Promise<{ applications: PpdbApplication[] }> {
    const applications = await this.service.listPpdbApplications();
    return { applications };
  }

  @Post('ppdb/:id/review')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('admin', 'staff', 'kepala_sekolah')
  async reviewPpdb(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReviewPpdbDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ application: PpdbApplication }> {
    const application = await this.service.reviewPpdb(id, dto, actor.id);
    return { application };
  }

  @Get('jobs')
  @RequireRoles('admin', 'staff', 'kepala_sekolah')
  async listJobs(): Promise<{ jobs: JobVacancy[] }> {
    const jobs = await this.service.listAllJobs();
    return { jobs };
  }

  @Post('jobs')
  @RequireRoles('admin', 'staff', 'kepala_sekolah')
  async createJob(
    @Body() dto: CreateJobVacancyDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ job: JobVacancy }> {
    const job = await this.service.createJob(dto, actor.id);
    return { job };
  }

  @Patch('jobs/:id/toggle')
  @RequireRoles('admin', 'staff', 'kepala_sekolah')
  async toggleJob(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ job: JobVacancy }> {
    const job = await this.service.toggleJob(id, actor.id);
    return { job };
  }

  @Delete('jobs/:id')
  @HttpCode(HttpStatus.OK)
  @RequireRoles('admin', 'staff')
  async deleteJob(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<{ ok: true }> {
    await this.service.deleteJob(id, actor.id);
    return { ok: true };
  }
}
