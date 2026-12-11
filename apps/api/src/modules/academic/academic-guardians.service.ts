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
import { AuthSession } from '../auth/entities/auth-session.entity.js';
import { User } from '../users/entities/user.entity.js';
import { generateTemporaryPassword } from './academic-people.service.js';
import type { CreateGuardianDto } from './dto/create-guardian.dto.js';
import type { LinkStudentGuardianDto } from './dto/link-student-guardian.dto.js';
import type { UpdateGuardianDto } from './dto/update-guardian.dto.js';
import { Guardian } from './entities/guardian.entity.js';
import { StudentGuardian } from './entities/student-guardian.entity.js';
import { Student } from './entities/student.entity.js';

export interface GuardianStudentSummary {
  studentId: string;
  loginId: string;
  fullName: string;
  relation: string;
}

export interface GuardianDirectoryItem {
  id: string;
  loginId: string;
  fullName: string;
  phone: string | null;
  isActive: boolean;
  students: GuardianStudentSummary[];
}

const GUARDIAN_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

@Injectable()
export class AcademicGuardiansService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Guardian)
    private readonly guardianRepo: Repository<Guardian>,
    @InjectRepository(Student)
    private readonly studentRepo: Repository<Student>,
    @InjectRepository(StudentGuardian)
    private readonly linkRepo: Repository<StudentGuardian>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(AuthSession)
    private readonly sessionRepo: Repository<AuthSession>,
    private readonly auditService: AuditService,
  ) {}

  private async generateUniqueGuardianLoginId(): Promise<string> {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const bytes = crypto.randomBytes(6);
      let suffix = '';
      for (let i = 0; i < 6; i += 1) {
        suffix += GUARDIAN_CODE_CHARS[bytes[i]! % GUARDIAN_CODE_CHARS.length];
      }
      const candidate = `W-${suffix}`;
      const exists = await this.userRepo
        .createQueryBuilder('u')
        .where('LOWER(u.login_id) = LOWER(:candidate)', { candidate })
        .getOne();
      if (!exists) {
        return candidate;
      }
    }
    throw new ConflictException('Gagal menghasilkan ID wali unik, coba lagi');
  }

  async listGuardians(): Promise<GuardianDirectoryItem[]> {
    const [guardians, links] = await Promise.all([
      this.guardianRepo.find({ relations: { user: true } }),
      this.linkRepo.find({ relations: { student: { user: true } } }),
    ]);

    const studentsByGuardian = new Map<string, GuardianStudentSummary[]>();
    for (const link of links) {
      const list = studentsByGuardian.get(link.guardianId) ?? [];
      list.push({
        studentId: link.studentId,
        loginId: link.student.user.loginId,
        fullName: link.student.user.fullName,
        relation: link.relation,
      });
      studentsByGuardian.set(link.guardianId, list);
    }

    return guardians
      .map((g) => ({
        id: g.userId,
        loginId: g.user.loginId,
        fullName: g.user.fullName,
        phone: g.phone,
        isActive: g.user.isActive,
        students: studentsByGuardian.get(g.userId) ?? [],
      }))
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }

  async createGuardian(
    dto: CreateGuardianDto,
    actorUserId: string,
  ): Promise<{ guardian: GuardianDirectoryItem; temporaryPassword: string }> {
    const fullName = dto.fullName.trim();
    if (!fullName) {
      throw new BadRequestException('Nama lengkap wali wajib diisi');
    }

    let linkedStudent: Student | null = null;
    if (dto.studentId) {
      linkedStudent = await this.studentRepo.findOne({
        where: { userId: dto.studentId },
        relations: { user: true },
      });
      if (!linkedStudent) {
        throw new NotFoundException('Murid yang dipilih tidak ditemukan');
      }
    }

    const loginId = await this.generateUniqueGuardianLoginId();
    const temporaryPassword = generateTemporaryPassword();
    const passwordHash = await argon2.hash(temporaryPassword, {
      type: argon2.argon2id,
    });
    const phone = dto.phone?.trim() || null;
    const relation = dto.relation?.trim() || 'Wali';

    const savedUser = await this.dataSource.transaction(async (manager) => {
      const user = await manager.save(
        User,
        manager.create(User, {
          loginId,
          userType: 'guardian',
          fullName,
          passwordHash,
          mustChangePassword: true,
          isActive: true,
        }),
      );

      const waliRole = await manager.findOneBy(Role, { code: 'wali_murid' });
      if (waliRole) {
        await manager.save(
          UserRole,
          manager.create(UserRole, { userId: user.id, roleId: waliRole.id }),
        );
      }

      await manager.save(
        Guardian,
        manager.create(Guardian, { userId: user.id, phone }),
      );

      if (linkedStudent) {
        await manager.save(
          StudentGuardian,
          manager.create(StudentGuardian, {
            studentId: linkedStudent.userId,
            guardianId: user.id,
            relation,
          }),
        );
      }

      return user;
    });

    await this.auditService.record({
      actorUserId,
      action: 'academic.guardian_created',
      entity: 'guardians',
      entityId: savedUser.id,
      meta: { loginId, studentId: linkedStudent?.userId ?? null },
    });

    return {
      guardian: {
        id: savedUser.id,
        loginId: savedUser.loginId,
        fullName: savedUser.fullName,
        phone,
        isActive: savedUser.isActive,
        students: linkedStudent
          ? [
              {
                studentId: linkedStudent.userId,
                loginId: linkedStudent.user.loginId,
                fullName: linkedStudent.user.fullName,
                relation,
              },
            ]
          : [],
      },
      temporaryPassword,
    };
  }

  async updateGuardian(
    guardianId: string,
    dto: UpdateGuardianDto,
    actorUserId: string,
  ): Promise<GuardianDirectoryItem> {
    const existing = await this.userRepo.findOneBy({ id: guardianId, userType: 'guardian' });
    if (!existing) {
      throw new NotFoundException('Wali murid tidak ditemukan');
    }

    const fullName = dto.fullName.trim();
    if (!fullName) {
      throw new BadRequestException('Nama lengkap wali wajib diisi');
    }
    const isActive = dto.isActive ?? existing.isActive;
    const phone = dto.phone === undefined ? undefined : dto.phone?.trim() || null;

    await this.dataSource.transaction(async (manager) => {
      await manager.update(User, { id: guardianId }, { fullName, isActive });
      const profile = await manager.findOneBy(Guardian, { userId: guardianId });
      if (profile) {
        if (phone !== undefined) {
          await manager.update(Guardian, { userId: guardianId }, { phone });
        }
      } else {
        await manager.save(
          Guardian,
          manager.create(Guardian, { userId: guardianId, phone: phone ?? null }),
        );
      }
    });

    await this.auditService.record({
      actorUserId,
      action: 'academic.guardian_updated',
      entity: 'guardians',
      entityId: guardianId,
      meta: { fullName, isActive },
    });

    const list = await this.listGuardians();
    const updated = list.find((g) => g.id === guardianId);
    if (!updated) {
      throw new NotFoundException('Wali murid tidak ditemukan');
    }
    return updated;
  }

  async linkStudentGuardian(
    dto: LinkStudentGuardianDto,
    actorUserId: string,
  ): Promise<{ ok: true }> {
    const [student, guardian] = await Promise.all([
      this.studentRepo.findOneBy({ userId: dto.studentId }),
      this.guardianRepo.findOneBy({ userId: dto.guardianId }),
    ]);

    if (!student) {
      throw new NotFoundException('Murid tidak ditemukan');
    }
    if (!guardian) {
      throw new NotFoundException('Wali murid tidak ditemukan');
    }

    const relation = dto.relation?.trim() || 'Wali';
    await this.linkRepo.save(
      this.linkRepo.create({
        studentId: dto.studentId,
        guardianId: dto.guardianId,
        relation,
      }),
    );

    await this.auditService.record({
      actorUserId,
      action: 'academic.student_guardian_linked',
      entity: 'student_guardians',
      entityId: `${dto.studentId}:${dto.guardianId}`,
      meta: { relation },
    });

    return { ok: true };
  }

  async unlinkStudentGuardian(
    studentId: string,
    guardianId: string,
    actorUserId: string,
  ): Promise<{ ok: true }> {
    const existing = await this.linkRepo.findOneBy({ studentId, guardianId });
    if (!existing) {
      throw new NotFoundException('Hubungan murid dan wali tidak ditemukan');
    }
    await this.linkRepo.delete({ studentId, guardianId });

    await this.auditService.record({
      actorUserId,
      action: 'academic.student_guardian_unlinked',
      entity: 'student_guardians',
      entityId: `${studentId}:${guardianId}`,
      meta: {},
    });

    return { ok: true };
  }

  async resetGuardianCardPassword(
    guardianId: string,
    actorUserId: string,
  ): Promise<{ guardian: GuardianDirectoryItem; temporaryPassword: string }> {
    const guardian = await this.guardianRepo.findOne({
      where: { userId: guardianId },
      relations: { user: true },
    });
    if (!guardian) {
      throw new NotFoundException('Wali murid tidak ditemukan');
    }

    const temporaryPassword = generateTemporaryPassword();
    guardian.user.passwordHash = await argon2.hash(temporaryPassword, {
      type: argon2.argon2id,
    });
    guardian.user.mustChangePassword = true;
    guardian.user.passwordChangeCount = 0;
    guardian.user.failedLoginAttempts = 0;
    guardian.user.lockedUntil = null;
    await this.userRepo.save(guardian.user);

    await this.sessionRepo.update(
      { userId: guardian.userId, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );

    await this.auditService.record({
      actorUserId,
      action: 'academic.guardian_card_reset',
      entity: 'guardians',
      entityId: guardian.userId,
      meta: { loginId: guardian.user.loginId },
    });

    const links = await this.linkRepo.find({
      where: { guardianId: guardian.userId },
      relations: { student: { user: true } },
    });

    return {
      guardian: {
        id: guardian.userId,
        loginId: guardian.user.loginId,
        fullName: guardian.user.fullName,
        phone: guardian.phone,
        isActive: guardian.user.isActive,
        students: links.map((l) => ({
          studentId: l.studentId,
          loginId: l.student.user.loginId,
          fullName: l.student.user.fullName,
          relation: l.relation,
        })),
      },
      temporaryPassword,
    };
  }
}
