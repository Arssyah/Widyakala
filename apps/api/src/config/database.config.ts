import path from 'node:path';
import { registerAs } from '@nestjs/config';
import type { DataSourceOptions } from 'typeorm';
import { AcademicYear } from '../modules/academic/entities/academic-year.entity.js';
import { ClassStudent } from '../modules/academic/entities/class-student.entity.js';
import { ClassSubject } from '../modules/academic/entities/class-subject.entity.js';
import { Guardian } from '../modules/academic/entities/guardian.entity.js';
import { SchoolClass } from '../modules/academic/entities/school-class.entity.js';
import { Semester } from '../modules/academic/entities/semester.entity.js';
import { StudentGuardian } from '../modules/academic/entities/student-guardian.entity.js';
import { Student } from '../modules/academic/entities/student.entity.js';
import { Subject } from '../modules/academic/entities/subject.entity.js';
import { Teacher } from '../modules/academic/entities/teacher.entity.js';
import { AppItem } from '../modules/access/entities/app.entity.js';
import { RoleAppAccess } from '../modules/access/entities/role-app-access.entity.js';
import { Role } from '../modules/access/entities/role.entity.js';
import { UserAppAccess } from '../modules/access/entities/user-app-access.entity.js';
import { UserRole } from '../modules/access/entities/user-role.entity.js';
import { AttendanceExcuseFile } from '../modules/attendance/entities/attendance-excuse-file.entity.js';
import { AttendanceRecord } from '../modules/attendance/entities/attendance-record.entity.js';
import { AuditLog } from '../modules/audit/entities/audit-log.entity.js';
import { AuthSession } from '../modules/auth/entities/auth-session.entity.js';
import { DocumentArchive } from '../modules/correspondence/entities/document-archive.entity.js';
import { LetterTemplate } from '../modules/correspondence/entities/letter-template.entity.js';
import { Letter } from '../modules/correspondence/entities/letter.entity.js';
import { ImportBatch } from '../modules/imports/entities/import-batch.entity.js';
import { InventoryItem } from '../modules/inventory/entities/inventory-item.entity.js';
import { InventoryRoom } from '../modules/inventory/entities/inventory-room.entity.js';
import { ProcurementRequest } from '../modules/inventory/entities/procurement-request.entity.js';
import { RoomRental } from '../modules/inventory/entities/room-rental.entity.js';
import { BookLoan } from '../modules/library/entities/book-loan.entity.js';
import { LibraryBook } from '../modules/library/entities/library-book.entity.js';
import { ReadingLog } from '../modules/library/entities/reading-log.entity.js';
import { JobVacancy } from '../modules/public-site/entities/job-vacancy.entity.js';
import { PpdbApplication } from '../modules/public-site/entities/ppdb-application.entity.js';
import { SchoolProfile } from '../modules/public-site/entities/school-profile.entity.js';
import { GradeEntry } from '../modules/report-card/entities/grade-entry.entity.js';
import { GradingPeriod } from '../modules/report-card/entities/grading-period.entity.js';
import { ReportCard } from '../modules/report-card/entities/report-card.entity.js';
import { SubjectKkm } from '../modules/report-card/entities/subject-kkm.entity.js';
import { UserDeletionRequest } from '../modules/users/entities/user-deletion-request.entity.js';
import { User } from '../modules/users/entities/user.entity.js';
import { loadRootEnv, requireEnv } from './env.js';

function toPosixGlob(filePath: string): string {
  return filePath.replace(/\\/g, '/');
}

/**
 * Build PostgreSQL connection options for both NestJS and TypeORM 1.0 CLI.
 * `synchronize` stays false so schema changes only happen via migrations.
 */
export function buildDatabaseOptions(): DataSourceOptions {
  loadRootEnv();

  const portRaw = process.env.DB_PORT?.trim() || '5432';
  const port = Number.parseInt(portRaw, 10);
  if (Number.isNaN(port) || port <= 0) {
    throw new Error(`Invalid DB_PORT value: ${portRaw}`);
  }

  return {
    type: 'postgres',
    host: process.env.DB_HOST?.trim() || '127.0.0.1',
    port,
    username: requireEnv('DB_USER'),
    password: requireEnv('DB_PASSWORD'),
    database: requireEnv('DB_NAME'),
    entities: [
      User,
      UserDeletionRequest,
      AuthSession,
      AuditLog,
      Role,
      UserRole,
      AppItem,
      RoleAppAccess,
      UserAppAccess,
      AcademicYear,
      Semester,
      Subject,
      SchoolClass,
      ClassSubject,
      Student,
      Teacher,
      Guardian,
      StudentGuardian,
      ClassStudent,
      ImportBatch,
      AttendanceRecord,
      AttendanceExcuseFile,
      SubjectKkm,
      GradingPeriod,
      GradeEntry,
      ReportCard,
      InventoryRoom,
      InventoryItem,
      ProcurementRequest,
      RoomRental,
      LibraryBook,
      BookLoan,
      ReadingLog,
      LetterTemplate,
      Letter,
      DocumentArchive,
      SchoolProfile,
      PpdbApplication,
      JobVacancy,
    ],
    migrations: [
      toPosixGlob(path.resolve(import.meta.dirname, '../database/migrations/*.js')),
    ],
    migrationsTableName: 'typeorm_migrations',
    synchronize: false,
    logging: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  };
}

export default registerAs('database', (): DataSourceOptions => buildDatabaseOptions());
