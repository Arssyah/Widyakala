import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccessModule } from '../access/access.module.js';
import { Role } from '../access/entities/role.entity.js';
import { UserRole } from '../access/entities/user-role.entity.js';
import { AuditModule } from '../audit/audit.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { AuthSession } from '../auth/entities/auth-session.entity.js';
import { User } from '../users/entities/user.entity.js';
import { AcademicEnrollmentsService } from './academic-enrollments.service.js';
import { AcademicGuardiansService } from './academic-guardians.service.js';
import { AcademicPeopleController } from './academic-people.controller.js';
import { AcademicPeopleService } from './academic-people.service.js';
import { AcademicStructureService } from './academic-structure.service.js';
import { AcademicYearsService } from './academic-years.service.js';
import { AcademicController } from './academic.controller.js';
import { AcademicYear } from './entities/academic-year.entity.js';
import { ClassStudent } from './entities/class-student.entity.js';
import { ClassSubject } from './entities/class-subject.entity.js';
import { Guardian } from './entities/guardian.entity.js';
import { SchoolClass } from './entities/school-class.entity.js';
import { Semester } from './entities/semester.entity.js';
import { StudentGuardian } from './entities/student-guardian.entity.js';
import { Student } from './entities/student.entity.js';
import { Subject } from './entities/subject.entity.js';
import { Teacher } from './entities/teacher.entity.js';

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
      Student,
      Teacher,
      Guardian,
      StudentGuardian,
      ClassStudent,
      User,
      Role,
      UserRole,
      AuthSession,
    ]),
  ],
  controllers: [AcademicController, AcademicPeopleController],
  providers: [
    AcademicYearsService,
    AcademicStructureService,
    AcademicPeopleService,
    AcademicGuardiansService,
    AcademicEnrollmentsService,
  ],
  exports: [AcademicPeopleService, AcademicGuardiansService],
})
export class AcademicModule {}
