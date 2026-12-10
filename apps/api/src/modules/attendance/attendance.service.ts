import crypto from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, DataSource, In, IsNull, type Repository } from 'typeorm';
import { ClassStudent } from '../academic/entities/class-student.entity.js';
import { SchoolClass } from '../academic/entities/school-class.entity.js';
import { StudentGuardian } from '../academic/entities/student-guardian.entity.js';
import { UserRole } from '../access/entities/user-role.entity.js';
import { AuditService } from '../audit/audit.service.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import type { RecordClassAttendanceDto } from './dto/record-class-attendance.dto.js';
import type { VerifyExcuseDto } from './dto/verify-excuse.dto.js';
import { AttendanceExcuseFile } from './entities/attendance-excuse-file.entity.js';
import {
  AttendanceRecord,
  type AttendanceStatus,
  type ExcuseStatus,
} from './entities/attendance-record.entity.js';
import { calculateExcuseDueDate } from './school-days.util.js';

export interface UploadedExcuseFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface ExcuseFileView {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface ClassDailyAttendanceRow {
  studentId: string;
  loginId: string;
  fullName: string;
  recordId: string | null;
  status: AttendanceStatus | null;
  excuseDueOn: string | null;
  excuseStatus: ExcuseStatus | null;
  note: string | null;
  latestFile: ExcuseFileView | null;
}

export interface ExcuseQueueItem {
  recordId: string;
  classId: string;
  className: string;
  studentId: string;
  studentNis: string;
  studentName: string;
  date: string;
  status: AttendanceStatus;
  excuseDueOn: string | null;
  excuseStatus: ExcuseStatus;
  isOverdue: boolean;
  note: string | null;
  latestFile: ExcuseFileView | null;
}

export interface ClassAttendanceSummaryRow {
  studentId: string;
  loginId: string;
  fullName: string;
  hadir: number;
  sakit: number;
  izin: number;
  alpa: number;
  overdueExcuses: number;
}

const MAX_EXCUSE_BYTES = 5 * 1024 * 1024;
const EXCUSE_EXT_BY_MIME: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};
const STAFF_ROLES = new Set(['admin', 'guru', 'wali_kelas', 'kepala_sekolah']);

@Injectable()
export class AttendanceService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(AttendanceRecord)
    private readonly recordRepo: Repository<AttendanceRecord>,
    @InjectRepository(AttendanceExcuseFile)
    private readonly fileRepo: Repository<AttendanceExcuseFile>,
    @InjectRepository(ClassStudent)
    private readonly classStudentRepo: Repository<ClassStudent>,
    @InjectRepository(SchoolClass)
    private readonly classRepo: Repository<SchoolClass>,
    @InjectRepository(StudentGuardian)
    private readonly studentGuardianRepo: Repository<StudentGuardian>,
    @InjectRepository(UserRole)
    private readonly userRoleRepo: Repository<UserRole>,
    private readonly auditService: AuditService,
  ) {}

  private resolveExcuseStorageRoot(): string {
    const custom = process.env.EXCUSE_STORAGE_DIR?.trim();
    if (custom) {
      return path.resolve(custom);
    }
    return path.resolve(process.cwd(), '../../data/excuses');
  }

  private async hasStaffRole(userId: string): Promise<boolean> {
    const roles = await this.userRoleRepo.find({
      where: { userId },
      relations: { role: true },
    });
    return roles.some((r) => STAFF_ROLES.has(r.role.code));
  }

  private async ensureCanAccessStudent(
    actor: AuthenticatedUser,
    studentId: string,
  ): Promise<void> {
    if (await this.hasStaffRole(actor.id)) {
      return;
    }
    const link = await this.studentGuardianRepo.findOneBy({
      studentId,
      guardianId: actor.id,
    });
    if (!link) {
      throw new ForbiddenException('Anda tidak berhak mengakses data murid ini');
    }
  }

  private async mapLatestFiles(
    recordIds: string[],
  ): Promise<Map<string, ExcuseFileView>> {
    const map = new Map<string, ExcuseFileView>();
    if (recordIds.length === 0) return map;

    const files = await this.fileRepo.find({
      where: {
        attendanceRecordId: In(recordIds),
        deletedAt: IsNull(),
      },
      order: { uploadedAt: 'DESC' },
    });

    for (const f of files) {
      if (!map.has(f.attendanceRecordId)) {
        map.set(f.attendanceRecordId, {
          id: f.id,
          originalName: f.originalName,
          mimeType: f.mimeType,
          sizeBytes: f.sizeBytes,
          uploadedAt: f.uploadedAt.toISOString(),
        });
      }
    }
    return map;
  }

  async getClassAttendance(
    classId: string,
    date: string,
  ): Promise<ClassDailyAttendanceRow[]> {
    const schoolClass = await this.classRepo.findOneBy({ id: classId });
    if (!schoolClass) {
      throw new NotFoundException('Kelas tidak ditemukan');
    }

    const roster = await this.classStudentRepo.find({
      where: { classId, leftOn: IsNull() },
      relations: { student: { user: true } },
    });

    const studentIds = roster.map((r) => r.studentId);
    const records =
      studentIds.length > 0
        ? await this.recordRepo.find({
            where: { studentId: In(studentIds), date },
          })
        : [];

    const recordByStudent = new Map(records.map((r) => [r.studentId, r]));
    const filesByRecord = await this.mapLatestFiles(records.map((r) => r.id));

    return roster
      .map((r) => {
        const rec = recordByStudent.get(r.studentId);
        return {
          studentId: r.studentId,
          loginId: r.student.user.loginId,
          fullName: r.student.user.fullName,
          recordId: rec?.id ?? null,
          status: rec?.status ?? null,
          excuseDueOn: rec?.excuseDueOn ?? null,
          excuseStatus: rec?.excuseStatus ?? null,
          note: rec?.note ?? null,
          latestFile: rec ? (filesByRecord.get(rec.id) ?? null) : null,
        };
      })
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }

  async saveClassAttendance(
    dto: RecordClassAttendanceDto,
    actorUserId: string,
  ): Promise<{ savedCount: number }> {
    const schoolClass = await this.classRepo.findOneBy({ id: dto.classId });
    if (!schoolClass) {
      throw new NotFoundException('Kelas tidak ditemukan');
    }

    const activeRoster = await this.classStudentRepo.findBy({
      classId: dto.classId,
      leftOn: IsNull(),
    });
    const allowedStudents = new Set(activeRoster.map((r) => r.studentId));
    for (const entry of dto.entries) {
      if (!allowedStudents.has(entry.studentId)) {
        throw new BadRequestException(
          'Salah satu murid tidak terdaftar aktif pada kelas ini',
        );
      }
    }

    const dueDateForExcuse = calculateExcuseDueDate(dto.date, 3);

    await this.dataSource.transaction(async (manager) => {
      for (const entry of dto.entries) {
        const existing = await manager.findOneBy(AttendanceRecord, {
          studentId: entry.studentId,
          date: dto.date,
        });

        const needsExcuse = entry.status === 'sakit' || entry.status === 'izin';
        const nextExcuseDueOn = needsExcuse ? dueDateForExcuse : null;
        const nextExcuseStatus: ExcuseStatus | null = needsExcuse
          ? existing?.excuseStatus && existing.excuseStatus !== 'none'
            ? existing.excuseStatus
            : 'none'
          : null;

        if (existing) {
          existing.classId = dto.classId;
          existing.status = entry.status;
          existing.excuseDueOn = nextExcuseDueOn;
          existing.excuseStatus = nextExcuseStatus;
          existing.note = entry.note?.trim() || null;
          existing.recordedBy = actorUserId;
          await manager.save(AttendanceRecord, existing);
        } else {
          await manager.save(
            AttendanceRecord,
            manager.create(AttendanceRecord, {
              classId: dto.classId,
              studentId: entry.studentId,
              date: dto.date,
              status: entry.status,
              excuseDueOn: nextExcuseDueOn,
              excuseStatus: nextExcuseStatus,
              note: entry.note?.trim() || null,
              recordedBy: actorUserId,
            }),
          );
        }
      }
    });

    await this.auditService.record({
      actorUserId,
      action: 'attendance.class_recorded',
      entity: 'attendance_records',
      entityId: `${dto.classId}:${dto.date}`,
      meta: { count: dto.entries.length, date: dto.date },
    });

    return { savedCount: dto.entries.length };
  }

  async listExcuses(
    actor: AuthenticatedUser,
    classId?: string,
  ): Promise<ExcuseQueueItem[]> {
    const isStaff = await this.hasStaffRole(actor.id);
    let whereClause: Record<string, unknown> = {
      status: In(['sakit', 'izin']),
    };

    if (isStaff) {
      if (classId) {
        whereClause = { ...whereClause, classId };
      }
    } else {
      const links = await this.studentGuardianRepo.findBy({
        guardianId: actor.id,
      });
      const childIds = links.map((l) => l.studentId);
      if (childIds.length === 0) {
        return [];
      }
      whereClause = { ...whereClause, studentId: In(childIds) };
    }

    const records = await this.recordRepo.find({
      where: whereClause,
      relations: { schoolClass: true, student: { user: true } },
      order: { date: 'DESC' },
      take: 100,
    });

    const filesByRecord = await this.mapLatestFiles(records.map((r) => r.id));
    const today = new Date().toISOString().slice(0, 10);

    return records.map((r) => {
      const excuseStatus: ExcuseStatus = r.excuseStatus ?? 'none';
      const isOverdue =
        excuseStatus === 'none' &&
        r.excuseDueOn !== null &&
        today > r.excuseDueOn;
      return {
        recordId: r.id,
        classId: r.classId,
        className: r.schoolClass.name,
        studentId: r.studentId,
        studentNis: r.student.user.loginId,
        studentName: r.student.user.fullName,
        date: r.date,
        status: r.status,
        excuseDueOn: r.excuseDueOn,
        excuseStatus,
        isOverdue,
        note: r.note,
        latestFile: filesByRecord.get(r.id) ?? null,
      };
    });
  }

  async uploadExcuseFile(
    recordId: string,
    file: UploadedExcuseFile | undefined,
    actor: AuthenticatedUser,
  ): Promise<ExcuseFileView> {
    if (!file || !file.buffer || file.size === 0) {
      throw new BadRequestException('File surat wajib dipilih');
    }
    if (file.size > MAX_EXCUSE_BYTES) {
      throw new BadRequestException('Ukuran file surat maksimal 5 MB');
    }
    const ext = EXCUSE_EXT_BY_MIME[file.mimetype];
    if (!ext) {
      throw new BadRequestException('Format surat harus PDF, PNG, JPG, atau WebP');
    }

    const record = await this.recordRepo.findOneBy({ id: recordId });
    if (!record) {
      throw new NotFoundException('Data absensi tidak ditemukan');
    }
    if (record.status !== 'sakit' && record.status !== 'izin') {
      throw new BadRequestException(
        'Lampiran surat hanya untuk status sakit atau izin',
      );
    }

    await this.ensureCanAccessStudent(actor, record.studentId);

    const rootDir = this.resolveExcuseStorageRoot();
    const recordDir = path.join(rootDir, record.id);
    mkdirSync(recordDir, { recursive: true });
    const storedName = `${crypto.randomUUID()}${ext}`;
    const fullPath = path.join(recordDir, storedName);
    writeFileSync(fullPath, file.buffer);

    const savedFile = await this.fileRepo.save(
      this.fileRepo.create({
        attendanceRecordId: record.id,
        originalName: file.originalname || `surat${ext}`,
        storagePath: path.relative(rootDir, fullPath),
        mimeType: file.mimetype,
        sizeBytes: file.size,
        uploadedBy: actor.id,
      }),
    );

    record.excuseStatus = 'submitted';
    record.excuseSubmittedAt = new Date();
    await this.recordRepo.save(record);

    await this.auditService.record({
      actorUserId: actor.id,
      action: 'attendance.excuse_uploaded',
      entity: 'attendance_excuse_files',
      entityId: savedFile.id,
      meta: { recordId: record.id, mimeType: file.mimetype, size: file.size },
    });

    return {
      id: savedFile.id,
      originalName: savedFile.originalName,
      mimeType: savedFile.mimeType,
      sizeBytes: savedFile.sizeBytes,
      uploadedAt: savedFile.uploadedAt.toISOString(),
    };
  }

  async verifyExcuse(
    recordId: string,
    dto: VerifyExcuseDto,
    actorUserId: string,
  ): Promise<{ ok: true }> {
    const record = await this.recordRepo.findOneBy({ id: recordId });
    if (!record) {
      throw new NotFoundException('Data absensi tidak ditemukan');
    }
    if (record.status !== 'sakit' && record.status !== 'izin') {
      throw new BadRequestException('Hanya status sakit/izin yang dapat diverifikasi');
    }

    record.excuseStatus = dto.decision;
    record.excuseVerifiedBy = actorUserId;
    record.excuseVerifiedAt = new Date();
    if (dto.note !== undefined) {
      record.note = dto.note.trim() || null;
    }
    await this.recordRepo.save(record);

    await this.auditService.record({
      actorUserId,
      action: 'attendance.excuse_verified',
      entity: 'attendance_records',
      entityId: record.id,
      meta: { decision: dto.decision },
    });

    return { ok: true };
  }

  async resolveExcuseFileForDownload(
    fileId: string,
    actor: AuthenticatedUser,
  ): Promise<{ fullPath: string; mimeType: string; originalName: string }> {
    const fileRow = await this.fileRepo.findOne({
      where: { id: fileId, deletedAt: IsNull() },
      relations: { record: true },
    });
    if (!fileRow) {
      throw new NotFoundException('Lampiran surat tidak ditemukan');
    }

    await this.ensureCanAccessStudent(actor, fileRow.record.studentId);

    const rootDir = this.resolveExcuseStorageRoot();
    const fullPath = path.resolve(rootDir, fileRow.storagePath);
    const rel = path.relative(rootDir, fullPath);
    if (rel.startsWith('..') || path.isAbsolute(rel) || !existsSync(fullPath)) {
      throw new NotFoundException('File lampiran sudah tidak tersedia');
    }

    return {
      fullPath,
      mimeType: fileRow.mimeType,
      originalName: fileRow.originalName,
    };
  }

  async getClassSummary(
    classId: string,
    fromDate: string,
    toDate: string,
  ): Promise<ClassAttendanceSummaryRow[]> {
    const roster = await this.classStudentRepo.find({
      where: { classId, leftOn: IsNull() },
      relations: { student: { user: true } },
    });
    const studentIds = roster.map((r) => r.studentId);
    const records =
      studentIds.length > 0
        ? await this.recordRepo.find({
            where: {
              studentId: In(studentIds),
              date: Between(fromDate, toDate),
            },
          })
        : [];

    const today = new Date().toISOString().slice(0, 10);
    const map = new Map<string, ClassAttendanceSummaryRow>();
    for (const r of roster) {
      map.set(r.studentId, {
        studentId: r.studentId,
        loginId: r.student.user.loginId,
        fullName: r.student.user.fullName,
        hadir: 0,
        sakit: 0,
        izin: 0,
        alpa: 0,
        overdueExcuses: 0,
      });
    }

    for (const rec of records) {
      const row = map.get(rec.studentId);
      if (!row) continue;
      row[rec.status] += 1;
      if (
        (rec.status === 'sakit' || rec.status === 'izin') &&
        (rec.excuseStatus === null || rec.excuseStatus === 'none') &&
        rec.excuseDueOn !== null &&
        today > rec.excuseDueOn
      ) {
        row.overdueExcuses += 1;
      }
    }

    return [...map.values()].sort((a, b) => a.fullName.localeCompare(b.fullName));
  }
}
