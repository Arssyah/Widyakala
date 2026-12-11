import crypto from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import argon2 from 'argon2';
import { DataSource, IsNull, type Repository } from 'typeorm';
import { Role } from '../access/entities/role.entity.js';
import { UserRole } from '../access/entities/user-role.entity.js';
import { AuditService } from '../audit/audit.service.js';
import { User } from '../users/entities/user.entity.js';
import type { CreateStudentDto } from './dto/create-student.dto.js';
import type { CreateTeacherDto } from './dto/create-teacher.dto.js';
import type { UpdateStudentDto } from './dto/update-student.dto.js';
import type { UpdateTeacherDto } from './dto/update-teacher.dto.js';
import { ClassStudent } from './entities/class-student.entity.js';
import { SchoolClass } from './entities/school-class.entity.js';
import { StudentGuardian } from './entities/student-guardian.entity.js';
import { Student, type StudentGender } from './entities/student.entity.js';
import { Teacher } from './entities/teacher.entity.js';

export interface StudentGuardianSummary {
  guardianId: string;
  loginId: string;
  fullName: string;
  phone: string | null;
  relation: string;
}

export interface StudentDirectoryItem {
  id: string;
  loginId: string;
  fullName: string;
  birthDate: string | null;
  gender: StudentGender | null;
  isActive: boolean;
  currentClassId: string | null;
  currentClassName: string | null;
  guardians: StudentGuardianSummary[];
}

export interface TeacherDirectoryItem {
  id: string;
  loginId: string;
  fullName: string;
  isActive: boolean;
  homeroomClassCount: number;
}

const PASSWORD_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

export function generateTemporaryPassword(length = 12): string {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += PASSWORD_ALPHABET[bytes[i]! % PASSWORD_ALPHABET.length];
  }
  return out;
}

@Injectable()
export class AcademicPeopleService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Student)
    private readonly studentRepo: Repository<Student>,
    @InjectRepository(Teacher)
    private readonly teacherRepo: Repository<Teacher>,
    @InjectRepository(StudentGuardian)
    private readonly studentGuardianRepo: Repository<StudentGuardian>,
    @InjectRepository(ClassStudent)
    private readonly classStudentRepo: Repository<ClassStudent>,
    @InjectRepository(SchoolClass)
    private readonly classRepo: Repository<SchoolClass>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly auditService: AuditService,
  ) {}

  async listStudents(): Promise<StudentDirectoryItem[]> {
    const [students, enrollments, links] = await Promise.all([
      this.studentRepo.find({
        relations: { user: true },
      }),
      this.classStudentRepo.find({
        where: { leftOn: IsNull() },
        relations: { schoolClass: true },
      }),
      this.studentGuardianRepo.find({
        relations: { guardian: { user: true } },
      }),
    ]);

    const classByStudent = new Map<string, { id: string; name: string }>();
    for (const row of enrollments) {
      if (!classByStudent.has(row.studentId)) {
        classByStudent.set(row.studentId, {
          id: row.classId,
          name: row.schoolClass.name,
        });
      }
    }

    const guardiansByStudent = new Map<string, StudentGuardianSummary[]>();
    for (const link of links) {
      const list = guardiansByStudent.get(link.studentId) ?? [];
      list.push({
        guardianId: link.guardianId,
        loginId: link.guardian.user.loginId,
        fullName: link.guardian.user.fullName,
        phone: link.guardian.phone,
        relation: link.relation,
      });
      guardiansByStudent.set(link.studentId, list);
    }

    return students
      .map((s) => {
        const cls = classByStudent.get(s.userId);
        return {
          id: s.userId,
          loginId: s.user.loginId,
          fullName: s.user.fullName,
          birthDate: s.birthDate,
          gender: s.gender,
          isActive: s.user.isActive,
          currentClassId: cls?.id ?? null,
          currentClassName: cls?.name ?? null,
          guardians: guardiansByStudent.get(s.userId) ?? [],
        };
      })
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }

  async createStudent(
    dto: CreateStudentDto,
    actorUserId: string,
  ): Promise<{ student: StudentDirectoryItem; temporaryPassword: string }> {
    const loginId = dto.loginId.trim().toUpperCase();
    const fullName = dto.fullName.trim();
    if (!loginId || !fullName) {
      throw new BadRequestException('NIS dan nama lengkap murid wajib diisi');
    }

    const duplicate = await this.userRepo
      .createQueryBuilder('u')
      .where('LOWER(u.login_id) = LOWER(:loginId)', { loginId })
      .getOne();
    if (duplicate) {
      throw new ConflictException(`NIS / ID login "${loginId}" sudah terdaftar`);
    }

    let targetClass: SchoolClass | null = null;
    if (dto.classId) {
      targetClass = await this.classRepo.findOneBy({ id: dto.classId });
      if (!targetClass) {
        throw new NotFoundException('Kelas tujuan tidak ditemukan');
      }
    }

    const temporaryPassword = generateTemporaryPassword();
    const passwordHash = await argon2.hash(temporaryPassword, {
      type: argon2.argon2id,
    });
    const today = new Date().toISOString().slice(0, 10);

    const savedUser = await this.dataSource.transaction(async (manager) => {
      const user = await manager.save(
        User,
        manager.create(User, {
          loginId,
          userType: 'student',
          fullName,
          passwordHash,
          mustChangePassword: true,
          isActive: true,
        }),
      );

      const muridRole = await manager.findOneBy(Role, { code: 'murid' });
      if (muridRole) {
        await manager.save(
          UserRole,
          manager.create(UserRole, { userId: user.id, roleId: muridRole.id }),
        );
      }

      await manager.save(
        Student,
        manager.create(Student, {
          userId: user.id,
          birthDate: dto.birthDate ?? null,
          gender: dto.gender ?? null,
        }),
      );

      if (targetClass) {
        await manager.save(
          ClassStudent,
          manager.create(ClassStudent, {
            classId: targetClass.id,
            studentId: user.id,
            joinedOn: today,
            leftOn: null,
          }),
        );
      }

      return user;
    });

    await this.auditService.record({
      actorUserId,
      action: 'academic.student_created',
      entity: 'students',
      entityId: savedUser.id,
      meta: { loginId, classId: targetClass?.id ?? null },
    });

    return {
      student: {
        id: savedUser.id,
        loginId: savedUser.loginId,
        fullName: savedUser.fullName,
        birthDate: dto.birthDate ?? null,
        gender: dto.gender ?? null,
        isActive: savedUser.isActive,
        currentClassId: targetClass?.id ?? null,
        currentClassName: targetClass?.name ?? null,
        guardians: [],
      },
      temporaryPassword,
    };
  }

  async updateStudent(
    studentId: string,
    dto: UpdateStudentDto,
    actorUserId: string,
  ): Promise<StudentDirectoryItem> {
    const existing = await this.userRepo.findOneBy({ id: studentId, userType: 'student' });
    if (!existing) {
      throw new NotFoundException('Murid tidak ditemukan');
    }

    const loginId = dto.loginId.trim().toUpperCase();
    const fullName = dto.fullName.trim();
    if (!loginId || !fullName) {
      throw new BadRequestException('NIS dan nama lengkap wajib diisi');
    }

    const duplicate = await this.userRepo
      .createQueryBuilder('u')
      .where('LOWER(u.login_id) = LOWER(:loginId)', { loginId })
      .andWhere('u.id != :id', { id: studentId })
      .getOne();
    if (duplicate) {
      throw new ConflictException(`NIS "${loginId}" sudah terdaftar`);
    }

    const isActive = dto.isActive ?? existing.isActive;
    const birthDate = dto.birthDate === undefined ? undefined : dto.birthDate || null;
    const gender = dto.gender === undefined ? undefined : dto.gender || null;

    await this.dataSource.transaction(async (manager) => {
      await manager.update(
        User,
        { id: studentId },
        { loginId, fullName, isActive },
      );

      const profile = await manager.findOneBy(Student, { userId: studentId });
      if (profile) {
        await manager.update(
          Student,
          { userId: studentId },
          {
            ...(birthDate !== undefined ? { birthDate } : {}),
            ...(gender !== undefined ? { gender } : {}),
          },
        );
      } else {
        await manager.save(
          Student,
          manager.create(Student, {
            userId: studentId,
            birthDate: birthDate ?? null,
            gender: gender ?? null,
          }),
        );
      }
    });

    await this.auditService.record({
      actorUserId,
      action: 'academic.student_updated',
      entity: 'students',
      entityId: studentId,
      meta: { loginId, fullName, isActive },
    });

    const list = await this.listStudents();
    const updated = list.find((s) => s.id === studentId);
    if (!updated) {
      throw new NotFoundException('Murid tidak ditemukan');
    }
    return updated;
  }

  async listTeachersDirectory(): Promise<TeacherDirectoryItem[]> {
    const [teacherProfiles, teacherUsers, classes] = await Promise.all([
      this.teacherRepo.find({ relations: { user: true } }),
      this.userRepo.findBy({ userType: 'teacher' }),
      this.classRepo.find(),
    ]);

    const homeroomCount = new Map<string, number>();
    for (const c of classes) {
      if (c.homeroomTeacherId) {
        homeroomCount.set(
          c.homeroomTeacherId,
          (homeroomCount.get(c.homeroomTeacherId) ?? 0) + 1,
        );
      }
    }

    const byId = new Map<string, TeacherDirectoryItem>();
    for (const t of teacherProfiles) {
      byId.set(t.userId, {
        id: t.userId,
        loginId: t.user.loginId,
        fullName: t.user.fullName,
        isActive: t.user.isActive,
        homeroomClassCount: homeroomCount.get(t.userId) ?? 0,
      });
    }
    for (const u of teacherUsers) {
      if (!byId.has(u.id)) {
        byId.set(u.id, {
          id: u.id,
          loginId: u.loginId,
          fullName: u.fullName,
          isActive: u.isActive,
          homeroomClassCount: homeroomCount.get(u.id) ?? 0,
        });
      }
    }

    return [...byId.values()].sort((a, b) => a.fullName.localeCompare(b.fullName));
  }

  async createTeacher(
    dto: CreateTeacherDto,
    actorUserId: string,
  ): Promise<{ teacher: TeacherDirectoryItem; temporaryPassword: string }> {
    const loginId = dto.loginId.trim().toUpperCase();
    const fullName = dto.fullName.trim();
    if (!loginId || !fullName) {
      throw new BadRequestException('NIP / ID guru dan nama lengkap wajib diisi');
    }

    const duplicate = await this.userRepo
      .createQueryBuilder('u')
      .where('LOWER(u.login_id) = LOWER(:loginId)', { loginId })
      .getOne();
    if (duplicate) {
      throw new ConflictException(`ID guru "${loginId}" sudah terdaftar`);
    }

    const temporaryPassword = generateTemporaryPassword();
    const passwordHash = await argon2.hash(temporaryPassword, {
      type: argon2.argon2id,
    });

    const savedUser = await this.dataSource.transaction(async (manager) => {
      const user = await manager.save(
        User,
        manager.create(User, {
          loginId,
          userType: 'teacher',
          fullName,
          passwordHash,
          mustChangePassword: true,
          isActive: true,
        }),
      );

      const guruRole = await manager.findOneBy(Role, { code: 'guru' });
      if (guruRole) {
        await manager.save(
          UserRole,
          manager.create(UserRole, { userId: user.id, roleId: guruRole.id }),
        );
      }

      await manager.save(Teacher, manager.create(Teacher, { userId: user.id }));
      return user;
    });

    await this.auditService.record({
      actorUserId,
      action: 'academic.teacher_created',
      entity: 'teachers',
      entityId: savedUser.id,
      meta: { loginId },
    });

    return {
      teacher: {
        id: savedUser.id,
        loginId: savedUser.loginId,
        fullName: savedUser.fullName,
        isActive: savedUser.isActive,
        homeroomClassCount: 0,
      },
      temporaryPassword,
    };
  }

  async updateTeacher(
    teacherId: string,
    dto: UpdateTeacherDto,
    actorUserId: string,
  ): Promise<TeacherDirectoryItem> {
    const existing = await this.userRepo.findOneBy({ id: teacherId, userType: 'teacher' });
    if (!existing) {
      throw new NotFoundException('Guru tidak ditemukan');
    }

    const loginId = dto.loginId.trim().toUpperCase();
    const fullName = dto.fullName.trim();
    if (!loginId || !fullName) {
      throw new BadRequestException('NIP / ID guru dan nama lengkap wajib diisi');
    }

    const duplicate = await this.userRepo
      .createQueryBuilder('u')
      .where('LOWER(u.login_id) = LOWER(:loginId)', { loginId })
      .andWhere('u.id != :id', { id: teacherId })
      .getOne();
    if (duplicate) {
      throw new ConflictException(`ID guru "${loginId}" sudah terdaftar`);
    }

    const isActive = dto.isActive ?? existing.isActive;
    await this.userRepo.update(
      { id: teacherId },
      { loginId, fullName, isActive },
    );

    await this.auditService.record({
      actorUserId,
      action: 'academic.teacher_updated',
      entity: 'teachers',
      entityId: teacherId,
      meta: { loginId, fullName, isActive },
    });

    const homeroomClassCount = await this.classRepo.countBy({
      homeroomTeacherId: teacherId,
    });

    return {
      id: teacherId,
      loginId,
      fullName,
      isActive,
      homeroomClassCount,
    };
  }
}
