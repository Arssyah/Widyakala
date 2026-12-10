import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccessModule } from '../access/access.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { JobVacancy } from './entities/job-vacancy.entity.js';
import { PpdbApplication } from './entities/ppdb-application.entity.js';
import { SchoolProfile } from './entities/school-profile.entity.js';
import {
  PublicSiteManageController,
  PublicSitePublicController,
} from './public-site.controller.js';
import { PublicSiteService } from './public-site.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([SchoolProfile, PpdbApplication, JobVacancy]),
    AuthModule,
    AccessModule,
    AuditModule,
  ],
  controllers: [PublicSitePublicController, PublicSiteManageController],
  providers: [PublicSiteService],
})
export class PublicSiteModule {}
