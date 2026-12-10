import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClassStudent } from '../academic/entities/class-student.entity.js';
import { ClassSubject } from '../academic/entities/class-subject.entity.js';
import { SchoolClass } from '../academic/entities/school-class.entity.js';
import { Semester } from '../academic/entities/semester.entity.js';
import { StudentGuardian } from '../academic/entities/student-guardian.entity.js';
import { Subject } from '../academic/entities/subject.entity.js';
import { AccessModule } from '../access/access.module.js';
import { UserRole } from '../access/entities/user-role.entity.js';
import { AttendanceRecord } from '../attendance/entities/attendance-record.entity.js';
import { AuditModule } from '../audit/audit.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { BookLoan } from '../library/entities/book-loan.entity.js';
import { ReadingLog } from '../library/entities/reading-log.entity.js';
import { GradeEntry } from './entities/grade-entry.entity.js';
import { GradingPeriod } from './entities/grading-period.entity.js';
import { ReportCard } from './entities/report-card.entity.js';
import { SubjectKkm } from './entities/subject-kkm.entity.js';
import { ReportCardGradingService } from './report-card-grading.service.js';
import { ReportCardController } from './report-card.controller.js';
import { ReportCardService } from './report-card.service.js';

@Module({
  imports: [
    AuthModule,
    AccessModule,
    AuditModule,
    TypeOrmModule.forFeature([
      SubjectKkm,
      GradingPeriod,
      GradeEntry,
      ReportCard,
      ClassSubject,
      ClassStudent,
      SchoolClass,
      Semester,
      Subject,
      StudentGuardian,
      UserRole,
      AttendanceRecord,
      BookLoan,
      ReadingLog,
    ]),
  ],
  controllers: [ReportCardController],
  providers: [ReportCardGradingService, ReportCardService],
})
export class ReportCardModule {}
