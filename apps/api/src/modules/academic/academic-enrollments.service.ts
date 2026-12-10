import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, type Repository } from 'typeorm';
import { AuditService } from '../audit/audit.service.js';
import type { EnrollClassStudentDto } from './dto/enroll-class-student.dto.js';
import { ClassStudent } from './entities/class-student.entity.js';
import { SchoolClass } from './entities/school-class.entity.js';
import { Student, type StudentGender } from './entities/student.entity.js';

export interface ClassRosterItem {
  enrollmentId: string;
  studentId: string;
  loginId: string;
  fullName: string;
  gender: StudentGender | null;
  joinedOn: string;
}

@Injectable()
export class AcademicEnrollmentsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(ClassStudent)
    private readonly classStudentRepo: Repository<ClassStudent>,
    @InjectRepository(SchoolClass)
    private readonly classRepo: Repository<SchoolClass>,
    @InjectRepository(Student)
    private readonly studentRepo: Repository<Student>,
    private readonly auditService: AuditService,
  ) {}

  async listClassStudents(classId: string): Promise<ClassRosterItem[]> {
    const schoolClass = await this.classRepo.findOneBy({ id: classId });
    if (!schoolClass) {
      throw new NotFoundException('Kelas tidak ditemukan');
    }

    const rows = await this.classStudentRepo.find({
      where: { classId, leftOn: IsNull() },
      relations: { student: { user: true } },
    });

    return rows
      .map((r) => ({
        enrollmentId: r.id,
        studentId: r.studentId,
        loginId: r.student.user.loginId,
        fullName: r.student.user.fullName,
        gender: r.student.gender,
        joinedOn: r.joinedOn,
      }))
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }

  async enrollStudent(
    classId: string,
    dto: EnrollClassStudentDto,
    actorUserId: string,
  ): Promise<ClassRosterItem> {
    const [targetClass, student] = await Promise.all([
      this.classRepo.findOneBy({ id: classId }),
      this.studentRepo.findOne({
        where: { userId: dto.studentId },
        relations: { user: true },
      }),
    ]);

    if (!targetClass) {
      throw new NotFoundException('Kelas tidak ditemukan');
    }
    if (!student) {
      throw new NotFoundException('Murid tidak ditemukan');
    }

    const today = dto.joinedOn ?? new Date().toISOString().slice(0, 10);

    const saved = await this.dataSource.transaction(async (manager) => {
      const existingInTarget = await manager.findOneBy(ClassStudent, {
        classId: targetClass.id,
        studentId: student.userId,
        leftOn: IsNull(),
      });
      if (existingInTarget) {
        return existingInTarget;
      }

      // Close any active enrollment in another class within the same academic year.
      const sameYearClasses = await manager.findBy(SchoolClass, {
        academicYearId: targetClass.academicYearId,
      });
      const sameYearIds = sameYearClasses.map((c) => c.id);
      if (sameYearIds.length > 0) {
        await manager
          .createQueryBuilder()
          .update(ClassStudent)
          .set({ leftOn: today })
          .where('student_id = :studentId', { studentId: student.userId })
          .andWhere('left_on IS NULL')
          .andWhere('class_id IN (:...sameYearIds)', { sameYearIds })
          .execute();
      }

      return manager.save(
        ClassStudent,
        manager.create(ClassStudent, {
          classId: targetClass.id,
          studentId: student.userId,
          joinedOn: today,
          leftOn: null,
        }),
      );
    });

    await this.auditService.record({
      actorUserId,
      action: 'academic.class_student_enrolled',
      entity: 'class_students',
      entityId: saved.id,
      meta: { classId: targetClass.id, studentId: student.userId },
    });

    return {
      enrollmentId: saved.id,
      studentId: student.userId,
      loginId: student.user.loginId,
      fullName: student.user.fullName,
      gender: student.gender,
      joinedOn: saved.joinedOn,
    };
  }

  async removeStudentFromClass(
    classId: string,
    studentId: string,
    actorUserId: string,
  ): Promise<void> {
    const active = await this.classStudentRepo.findOneBy({
      classId,
      studentId,
      leftOn: IsNull(),
    });
    if (!active) {
      throw new NotFoundException('Murid tidak terdaftar aktif pada kelas ini');
    }

    const today = new Date().toISOString().slice(0, 10);
    active.leftOn = today >= active.joinedOn ? today : active.joinedOn;
    await this.classStudentRepo.save(active);

    await this.auditService.record({
      actorUserId,
      action: 'academic.class_student_removed',
      entity: 'class_students',
      entityId: active.id,
      meta: { classId, studentId, leftOn: active.leftOn },
    });
  }
}
