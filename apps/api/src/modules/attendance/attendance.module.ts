import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClassStudent } from '../academic/entities/class-student.entity.js';
import { SchoolClass } from '../academic/entities/school-class.entity.js';
import { StudentGuardian } from '../academic/entities/student-guardian.entity.js';
import { AccessModule } from '../access/access.module.js';
import { UserRole } from '../access/entities/user-role.entity.js';
import { AuditModule } from '../audit/audit.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { AttendanceController } from './attendance.controller.js';
import { AttendanceService } from './attendance.service.js';
import { AttendanceExcuseFile } from './entities/attendance-excuse-file.entity.js';
import { AttendanceRecord } from './entities/attendance-record.entity.js';

@Module({
  imports: [
    AuthModule,
    AccessModule,
    AuditModule,
    TypeOrmModule.forFeature([
      AttendanceRecord,
      AttendanceExcuseFile,
      ClassStudent,
      SchoolClass,
      StudentGuardian,
      UserRole,
    ]),
  ],
  controllers: [AttendanceController],
  providers: [AttendanceService],
  exports: [AttendanceService],
})
export class AttendanceModule {}
