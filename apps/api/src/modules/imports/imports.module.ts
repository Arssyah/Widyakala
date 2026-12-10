import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AcademicModule } from '../academic/academic.module.js';
import { AcademicYear } from '../academic/entities/academic-year.entity.js';
import { SchoolClass } from '../academic/entities/school-class.entity.js';
import { AccessModule } from '../access/access.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { User } from '../users/entities/user.entity.js';
import { ImportBatch } from './entities/import-batch.entity.js';
import { ImportsController } from './imports.controller.js';
import { ImportsService } from './imports.service.js';

@Module({
  imports: [
    AuthModule,
    AccessModule,
    AuditModule,
    AcademicModule,
    TypeOrmModule.forFeature([ImportBatch, User, AcademicYear, SchoolClass]),
  ],
  controllers: [ImportsController],
  providers: [ImportsService],
})
export class ImportsModule {}
