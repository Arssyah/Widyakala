import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Not, type Repository } from 'typeorm';
import { UserRole } from '../access/entities/user-role.entity.js';
import { AuditService } from '../audit/audit.service.js';
import { TenantService } from '../tenant/tenant.service.js';
import { User } from '../users/entities/user.entity.js';
import type { CreateClassDto } from './dto/create-class.dto.js';
import type { CreateSubjectDto } from './dto/create-subject.dto.js';
import type { UpdateClassDto } from './dto/update-class.dto.js';
import type { UpdateSubjectDto } from './dto/update-subject.dto.js';
import type { UpsertClassSubjectDto } from './dto/upsert-class-subject.dto.js';
import { AcademicYear } from './entities/academic-year.entity.js';
import { ClassSubject } from './entities/class-subject.entity.js';
import { SchoolClass } from './entities/school-class.entity.js';
import { Subject } from './entities/subject.entity.js';

export interface TeacherOptionView {
  id: string;
  loginId: string;
  fullName: string;
}

export interface ClassSubjectView {
  id: string;
  classId: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  teacherId: string | null;
  teacherName: string | null;
}

export interface SchoolClassView {
  id: string;
  academicYearId: string;
  academicYearName: string;
  name: string;
  levelCode: string;
  gradeNumber: number;
  homeroomTeacherId: string | null;
  homeroomTeacherName: string | null;
  subjectCount: number;
}

@Injectable()
export class AcademicStructureService {
  constructor(
    @InjectRepository(Subject)
    private readonly subjectRepo: Repository<Subject>,
    @InjectRepository(SchoolClass)
    private readonly classRepo: Repository<SchoolClass>,
    @InjectRepository(ClassSubject)
    private readonly classSubjectRepo: Repository<ClassSubject>,
    @InjectRepository(AcademicYear)
    private readonly yearRepo: Repository<AcademicYear>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(UserRole)
    private readonly userRoleRepo: Repository<UserRole>,
    private readonly tenantService: TenantService,
    private readonly auditService: AuditService,
  ) {}

  private defaultLevelCode(): string {
    return this.tenantService.getPublicTenant().levelCode || 'SD';
  }

  private async ensureTeacherValid(teacherId: string): Promise<User> {
    const teacher = await this.userRepo.findOneBy({ id: teacherId });
    if (!teacher || !teacher.isActive) {
      throw new BadRequestException('Guru tidak ditemukan atau tidak aktif');
    }

    if (teacher.userType === 'teacher') {
      return teacher;
    }

    const roles = await this.userRoleRepo.find({
      where: { userId: teacher.id },
      relations: { role: true },
    });
    const hasTeacherRole = roles.some((r) =>
      ['guru', 'wali_kelas'].includes(r.role.code),
    );
    if (!hasTeacherRole) {
      throw new BadRequestException('Pengguna yang dipilih bukan guru');
    }
    return teacher;
  }

  async listSubjects(levelCode?: string): Promise<Subject[]> {
    const where = levelCode?.trim()
      ? { levelCode: levelCode.trim().toUpperCase() }
      : {};
    return this.subjectRepo.find({
      where,
      order: { levelCode: 'ASC', code: 'ASC' },
    });
  }

  async createSubject(
    dto: CreateSubjectDto,
    actorUserId: string,
  ): Promise<Subject> {
    const code = dto.code.trim().toUpperCase();
    const name = dto.name.trim();
    const levelCode = (dto.levelCode?.trim() || this.defaultLevelCode()).toUpperCase();
    if (!code || !name) {
      throw new BadRequestException('Kode dan nama mata pelajaran wajib diisi');
    }

    const existing = await this.subjectRepo.findOneBy({ code, levelCode });
    if (existing) {
      throw new ConflictException(
        `Mata pelajaran "${code}" untuk jenjang ${levelCode} sudah ada`,
      );
    }

    const saved = await this.subjectRepo.save(
      this.subjectRepo.create({ code, name, levelCode }),
    );

    await this.auditService.record({
      actorUserId,
      action: 'academic.subject_created',
      entity: 'subjects',
      entityId: saved.id,
      meta: { code, name, levelCode },
    });

    return saved;
  }

  async updateSubject(
    subjectId: string,
    dto: UpdateSubjectDto,
    actorUserId: string,
  ): Promise<Subject> {
    const subject = await this.subjectRepo.findOneBy({ id: subjectId });
    if (!subject) {
      throw new NotFoundException('Mata pelajaran tidak ditemukan');
    }

    const code = dto.code.trim().toUpperCase();
    const name = dto.name.trim();
    const levelCode = (dto.levelCode?.trim() || subject.levelCode).toUpperCase();
    if (!code || !name) {
      throw new BadRequestException('Kode dan nama mata pelajaran wajib diisi');
    }

    const duplicate = await this.subjectRepo.findOneBy({
      code,
      levelCode,
      id: Not(subjectId),
    });
    if (duplicate) {
      throw new ConflictException(
        `Mata pelajaran "${code}" untuk jenjang ${levelCode} sudah ada`,
      );
    }

    subject.code = code;
    subject.name = name;
    subject.levelCode = levelCode;
    const saved = await this.subjectRepo.save(subject);

    await this.auditService.record({
      actorUserId,
      action: 'academic.subject_updated',
      entity: 'subjects',
      entityId: saved.id,
      meta: { code, name, levelCode },
    });

    return saved;
  }

  async deleteSubject(subjectId: string, actorUserId: string): Promise<void> {
    const subject = await this.subjectRepo.findOneBy({ id: subjectId });
    if (!subject) {
      throw new NotFoundException('Mata pelajaran tidak ditemukan');
    }
    await this.subjectRepo.delete({ id: subjectId });
    await this.auditService.record({
      actorUserId,
      action: 'academic.subject_deleted',
      entity: 'subjects',
      entityId: subjectId,
      meta: { code: subject.code, levelCode: subject.levelCode },
    });
  }

  async listTeachers(): Promise<TeacherOptionView[]> {
    const [teacherUsers, roleAssignments] = await Promise.all([
      this.userRepo.findBy({ userType: 'teacher', isActive: true }),
      this.userRoleRepo.find({ relations: { role: true } }),
    ]);

    const teacherIds = new Set(teacherUsers.map((u) => u.id));
    for (const assignment of roleAssignments) {
      if (['guru', 'wali_kelas'].includes(assignment.role.code)) {
        teacherIds.add(assignment.userId);
      }
    }

    if (teacherIds.size === 0) {
      return [];
    }

    const users = await this.userRepo.find({
      where: { id: In([...teacherIds]), isActive: true },
      order: { fullName: 'ASC' },
    });

    return users.map((u) => ({
      id: u.id,
      loginId: u.loginId,
      fullName: u.fullName,
    }));
  }

  async listClasses(academicYearId?: string): Promise<SchoolClassView[]> {
    const classes = await this.classRepo.find({
      where: academicYearId ? { academicYearId } : {},
      relations: { academicYear: true, homeroomTeacher: true },
      order: { gradeNumber: 'ASC', name: 'ASC' },
    });

    if (classes.length === 0) {
      return [];
    }

    const classSubjects = await this.classSubjectRepo.findBy({
      classId: In(classes.map((c) => c.id)),
    });
    const counts = new Map<string, number>();
    for (const cs of classSubjects) {
      counts.set(cs.classId, (counts.get(cs.classId) ?? 0) + 1);
    }

    return classes.map((c) => ({
      id: c.id,
      academicYearId: c.academicYearId,
      academicYearName: c.academicYear.name,
      name: c.name,
      levelCode: c.levelCode,
      gradeNumber: c.gradeNumber,
      homeroomTeacherId: c.homeroomTeacherId,
      homeroomTeacherName: c.homeroomTeacher?.fullName ?? null,
      subjectCount: counts.get(c.id) ?? 0,
    }));
  }

  async createClass(
    dto: CreateClassDto,
    actorUserId: string,
  ): Promise<SchoolClassView> {
    const year = await this.yearRepo.findOneBy({ id: dto.academicYearId });
    if (!year) {
      throw new NotFoundException('Tahun ajaran tidak ditemukan');
    }

    const name = dto.name.trim();
    if (!name) {
      throw new BadRequestException('Nama kelas wajib diisi');
    }

    const duplicate = await this.classRepo.findOneBy({
      academicYearId: dto.academicYearId,
      name,
    });
    if (duplicate) {
      throw new ConflictException(`Kelas "${name}" sudah ada pada tahun ajaran ini`);
    }

    let teacher: User | null = null;
    if (dto.homeroomTeacherId) {
      teacher = await this.ensureTeacherValid(dto.homeroomTeacherId);
    }

    const levelCode = (dto.levelCode?.trim() || this.defaultLevelCode()).toUpperCase();
    const saved = await this.classRepo.save(
      this.classRepo.create({
        academicYearId: year.id,
        name,
        levelCode,
        gradeNumber: dto.gradeNumber,
        homeroomTeacherId: teacher?.id ?? null,
      }),
    );

    await this.auditService.record({
      actorUserId,
      action: 'academic.class_created',
      entity: 'classes',
      entityId: saved.id,
      meta: { academicYearId: year.id, name, gradeNumber: dto.gradeNumber },
    });

    return {
      id: saved.id,
      academicYearId: year.id,
      academicYearName: year.name,
      name: saved.name,
      levelCode: saved.levelCode,
      gradeNumber: saved.gradeNumber,
      homeroomTeacherId: saved.homeroomTeacherId,
      homeroomTeacherName: teacher?.fullName ?? null,
      subjectCount: 0,
    };
  }

  async updateClass(
    classId: string,
    dto: UpdateClassDto,
    actorUserId: string,
  ): Promise<SchoolClassView> {
    const existing = await this.classRepo.findOne({
      where: { id: classId },
      relations: { academicYear: true, homeroomTeacher: true },
    });
    if (!existing) {
      throw new NotFoundException('Kelas tidak ditemukan');
    }

    if (dto.name !== undefined) {
      const nextName = dto.name.trim();
      if (!nextName) {
        throw new BadRequestException('Nama kelas tidak boleh kosong');
      }
      if (nextName !== existing.name) {
        const dup = await this.classRepo.findOneBy({
          academicYearId: existing.academicYearId,
          name: nextName,
        });
        if (dup) {
          throw new ConflictException(`Kelas "${nextName}" sudah ada pada tahun ajaran ini`);
        }
        existing.name = nextName;
      }
    }

    if (dto.gradeNumber !== undefined) {
      existing.gradeNumber = dto.gradeNumber;
    }

    let teacherName = existing.homeroomTeacher?.fullName ?? null;
    if (dto.homeroomTeacherId !== undefined) {
      if (dto.homeroomTeacherId === null) {
        existing.homeroomTeacher = null;
        existing.homeroomTeacherId = null;
        teacherName = null;
      } else {
        const teacher = await this.ensureTeacherValid(dto.homeroomTeacherId);
        existing.homeroomTeacher = teacher;
        existing.homeroomTeacherId = teacher.id;
        teacherName = teacher.fullName;
      }
    }

    const saved = await this.classRepo.save(existing);
    const subjectCount = await this.classSubjectRepo.countBy({ classId: saved.id });

    await this.auditService.record({
      actorUserId,
      action: 'academic.class_updated',
      entity: 'classes',
      entityId: saved.id,
      meta: {
        name: saved.name,
        gradeNumber: saved.gradeNumber,
        homeroomTeacherId: saved.homeroomTeacherId,
      },
    });

    return {
      id: saved.id,
      academicYearId: saved.academicYearId,
      academicYearName: existing.academicYear.name,
      name: saved.name,
      levelCode: saved.levelCode,
      gradeNumber: saved.gradeNumber,
      homeroomTeacherId: saved.homeroomTeacherId,
      homeroomTeacherName: teacherName,
      subjectCount,
    };
  }

  async listClassSubjects(classId: string): Promise<ClassSubjectView[]> {
    const schoolClass = await this.classRepo.findOneBy({ id: classId });
    if (!schoolClass) {
      throw new NotFoundException('Kelas tidak ditemukan');
    }

    const rows = await this.classSubjectRepo.find({
      where: { classId },
      relations: { subject: true, teacher: true },
    });

    return rows
      .map((r) => ({
        id: r.id,
        classId: r.classId,
        subjectId: r.subjectId,
        subjectCode: r.subject.code,
        subjectName: r.subject.name,
        teacherId: r.teacherId,
        teacherName: r.teacher?.fullName ?? null,
      }))
      .sort((a, b) => a.subjectCode.localeCompare(b.subjectCode));
  }

  async upsertClassSubject(
    classId: string,
    dto: UpsertClassSubjectDto,
    actorUserId: string,
  ): Promise<ClassSubjectView> {
    const [schoolClass, subject] = await Promise.all([
      this.classRepo.findOneBy({ id: classId }),
      this.subjectRepo.findOneBy({ id: dto.subjectId }),
    ]);

    if (!schoolClass) {
      throw new NotFoundException('Kelas tidak ditemukan');
    }
    if (!subject) {
      throw new NotFoundException('Mata pelajaran tidak ditemukan');
    }

    let teacher: User | null = null;
    if (dto.teacherId) {
      teacher = await this.ensureTeacherValid(dto.teacherId);
    }

    let record = await this.classSubjectRepo.findOneBy({
      classId,
      subjectId: dto.subjectId,
    });
    if (record) {
      record.teacherId = teacher?.id ?? null;
    } else {
      record = this.classSubjectRepo.create({
        classId,
        subjectId: dto.subjectId,
        teacherId: teacher?.id ?? null,
      });
    }

    const saved = await this.classSubjectRepo.save(record);

    await this.auditService.record({
      actorUserId,
      action: 'academic.class_subject_saved',
      entity: 'class_subjects',
      entityId: saved.id,
      meta: {
        classId,
        subjectId: dto.subjectId,
        teacherId: saved.teacherId,
      },
    });

    return {
      id: saved.id,
      classId: saved.classId,
      subjectId: saved.subjectId,
      subjectCode: subject.code,
      subjectName: subject.name,
      teacherId: saved.teacherId,
      teacherName: teacher?.fullName ?? null,
    };
  }

  async removeClassSubject(
    classId: string,
    classSubjectId: string,
    actorUserId: string,
  ): Promise<void> {
    const row = await this.classSubjectRepo.findOneBy({
      id: classSubjectId,
      classId,
    });
    if (!row) {
      throw new NotFoundException('Penugasan mata pelajaran tidak ditemukan');
    }
    await this.classSubjectRepo.delete({ id: classSubjectId });
    await this.auditService.record({
      actorUserId,
      action: 'academic.class_subject_removed',
      entity: 'class_subjects',
      entityId: classSubjectId,
      meta: { classId, subjectId: row.subjectId },
    });
  }
}
