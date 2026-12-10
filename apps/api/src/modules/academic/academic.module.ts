import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccessModule } from '../access/access.module.js';
import { UserRole } from '../access/entities/user-role.entity.js';
import { AuditModule } from '../audit/audit.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { User } from '../users/entities/user.entity.js';
import { AcademicStructureService } from './academic-structure.service.js';
import { AcademicYearsService } from './academic-years.service.js';
import { AcademicController } from './academic.controller.js';
import { AcademicYear } from './entities/academic-year.entity.js';
import { ClassSubject } from './entities/class-subject.entity.js';
import { SchoolClass } from './entities/school-class.entity.js';
import { Semester } from './entities/semester.entity.js';
import { Subject } from './entities/subject.entity.js';

@Module({
  imports: [
    AuthModule,
    AccessModule,
    AuditModule,
    TypeOrmModule.forFeature([
      AcademicYear,
      Semester,
      Subject,
      SchoolClass,
      ClassSubject,
      User,
      UserRole,
    ]),
  ],
  controllers: [AcademicController],
  providers: [AcademicYearsService, AcademicStructureService],
  exports: [AcademicYearsService, AcademicStructureService, TypeOrmModule],
})
export class AcademicModule {}
