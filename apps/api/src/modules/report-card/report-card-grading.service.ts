import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, IsNull, type Repository } from 'typeorm';
import { ClassStudent } from '../academic/entities/class-student.entity.js';
import { ClassSubject } from '../academic/entities/class-subject.entity.js';
import { Semester } from '../academic/entities/semester.entity.js';
import { Subject } from '../academic/entities/subject.entity.js';
import { AuditService } from '../audit/audit.service.js';
import type {
  SaveGradesDto,
  SetPeriodLockDto,
  UpsertKkmDto,
} from './dto/report-card.dto.js';
import { GradeEntry } from './entities/grade-entry.entity.js';
import {
  GradingPeriod,
  type ReportPeriod,
} from './entities/grading-period.entity.js';
import { SubjectKkm } from './entities/subject-kkm.entity.js';

export interface SubjectKkmView {
  id: string;
  academicYearId: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  gradeNumber: number;
  kkm: number;
}

export interface GradeSheetRowView {
  studentId: string;
  loginId: string;
  fullName: string;
  score: number | null;
  descriptiveNote: string | null;
}

export interface GradeSheetView {
  semesterId: string;
  classSubjectId: string;
  period: ReportPeriod;
  kkm: number | null;
  isPeriodLocked: boolean;
  rows: GradeSheetRowView[];
}

@Injectable()
export class ReportCardGradingService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(SubjectKkm)
    private readonly kkmRepo: Repository<SubjectKkm>,
    @InjectRepository(GradingPeriod)
    private readonly periodRepo: Repository<GradingPeriod>,
    @InjectRepository(GradeEntry)
    private readonly gradeRepo: Repository<GradeEntry>,
    @InjectRepository(ClassSubject)
    private readonly classSubjectRepo: Repository<ClassSubject>,
    @InjectRepository(ClassStudent)
    private readonly classStudentRepo: Repository<ClassStudent>,
    @InjectRepository(Semester)
    private readonly semesterRepo: Repository<Semester>,
    @InjectRepository(Subject)
    private readonly subjectRepo: Repository<Subject>,
    private readonly auditService: AuditService,
  ) {}

  async listKkm(
    academicYearId: string,
    gradeNumber?: number,
  ): Promise<SubjectKkmView[]> {
    const where: Record<string, unknown> = { academicYearId };
    if (gradeNumber !== undefined) {
      where.gradeNumber = gradeNumber;
    }
    const rows = await this.kkmRepo.find({
      where,
      relations: { subject: true },
      order: { gradeNumber: 'ASC' },
    });
    return rows
      .map((r) => ({
        id: r.id,
        academicYearId: r.academicYearId,
        subjectId: r.subjectId,
        subjectCode: r.subject.code,
        subjectName: r.subject.name,
        gradeNumber: r.gradeNumber,
        kkm: Number(r.kkm),
      }))
      .sort(
        (a, b) =>
          a.gradeNumber - b.gradeNumber ||
          a.subjectCode.localeCompare(b.subjectCode),
      );
  }

  async upsertKkm(
    dto: UpsertKkmDto,
    actorUserId: string,
  ): Promise<SubjectKkmView> {
    const subject = await this.subjectRepo.findOneBy({ id: dto.subjectId });
    if (!subject) {
      throw new NotFoundException('Mata pelajaran master tidak ditemukan');
    }

    let existing = await this.kkmRepo.findOneBy({
      academicYearId: dto.academicYearId,
      subjectId: dto.subjectId,
      gradeNumber: dto.gradeNumber,
    });

    if (existing) {
      existing.kkm = dto.kkm.toFixed(2);
      existing.setBy = actorUserId;
    } else {
      existing = this.kkmRepo.create({
        academicYearId: dto.academicYearId,
        subjectId: dto.subjectId,
        gradeNumber: dto.gradeNumber,
        kkm: dto.kkm.toFixed(2),
        setBy: actorUserId,
      });
    }

    const saved = await this.kkmRepo.save(existing);

    await this.auditService.record({
      actorUserId,
      action: 'report_card.kkm_saved',
      entity: 'subject_kkm',
      entityId: saved.id,
      meta: {
        subjectId: dto.subjectId,
        gradeNumber: dto.gradeNumber,
        kkm: dto.kkm,
      },
    });

    return {
      id: saved.id,
      academicYearId: saved.academicYearId,
      subjectId: saved.subjectId,
      subjectCode: subject.code,
      subjectName: subject.name,
      gradeNumber: saved.gradeNumber,
      kkm: Number(saved.kkm),
    };
  }

  async getPeriodStatus(
    semesterId: string,
    period: ReportPeriod,
  ): Promise<{ semesterId: string; period: ReportPeriod; isLocked: boolean }> {
    const row = await this.periodRepo.findOneBy({ semesterId, period });
    return {
      semesterId,
      period,
      isLocked: row?.isLocked ?? false,
    };
  }

  async setPeriodLock(
    dto: SetPeriodLockDto,
    actorUserId: string,
  ): Promise<{ semesterId: string; period: ReportPeriod; isLocked: boolean }> {
    const semester = await this.semesterRepo.findOneBy({ id: dto.semesterId });
    if (!semester) {
      throw new NotFoundException('Semester tidak ditemukan');
    }

    let row = await this.periodRepo.findOneBy({
      semesterId: dto.semesterId,
      period: dto.period,
    });
    if (row) {
      row.isLocked = dto.isLocked;
      row.updatedBy = actorUserId;
    } else {
      row = this.periodRepo.create({
        semesterId: dto.semesterId,
        period: dto.period,
        isLocked: dto.isLocked,
        updatedBy: actorUserId,
      });
    }
    const saved = await this.periodRepo.save(row);

    await this.auditService.record({
      actorUserId,
      action: 'report_card.period_lock_updated',
      entity: 'grading_periods',
      entityId: saved.id,
      meta: { semesterId: dto.semesterId, period: dto.period, isLocked: dto.isLocked },
    });

    return {
      semesterId: saved.semesterId,
      period: saved.period,
      isLocked: saved.isLocked,
    };
  }

  async getGradeSheet(
    semesterId: string,
    classSubjectId: string,
    period: ReportPeriod,
  ): Promise<GradeSheetView> {
    const cs = await this.classSubjectRepo.findOne({
      where: { id: classSubjectId },
      relations: { schoolClass: true },
    });
    if (!cs) {
      throw new NotFoundException('Penugasan mata pelajaran kelas tidak ditemukan');
    }

    const [kkmRow, periodStatus, roster] = await Promise.all([
      this.kkmRepo.findOneBy({
        academicYearId: cs.schoolClass.academicYearId,
        subjectId: cs.subjectId,
        gradeNumber: cs.schoolClass.gradeNumber,
      }),
      this.getPeriodStatus(semesterId, period),
      this.classStudentRepo.find({
        where: { classId: cs.classId, leftOn: IsNull() },
        relations: { student: { user: true } },
      }),
    ]);

    const studentIds = roster.map((r) => r.studentId);
    const entries =
      studentIds.length > 0
        ? await this.gradeRepo.find({
            where: {
              semesterId,
              classSubjectId,
              period,
              studentId: In(studentIds),
            },
          })
        : [];
    const entryByStudent = new Map(entries.map((e) => [e.studentId, e]));

    return {
      semesterId,
      classSubjectId,
      period,
      kkm: kkmRow ? Number(kkmRow.kkm) : null,
      isPeriodLocked: periodStatus.isLocked,
      rows: roster
        .map((r) => {
          const e = entryByStudent.get(r.studentId);
          return {
            studentId: r.studentId,
            loginId: r.student.user.loginId,
            fullName: r.student.user.fullName,
            score: e?.score !== null && e?.score !== undefined ? Number(e.score) : null,
            descriptiveNote: e?.descriptiveNote ?? null,
          };
        })
        .sort((a, b) => a.fullName.localeCompare(b.fullName)),
    };
  }

  async saveGrades(
    dto: SaveGradesDto,
    actorUserId: string,
  ): Promise<{ savedCount: number }> {
    const cs = await this.classSubjectRepo.findOne({
      where: { id: dto.classSubjectId },
      relations: { schoolClass: true },
    });
    if (!cs) {
      throw new NotFoundException('Mata pelajaran kelas tidak ditemukan');
    }

    const periodStatus = await this.getPeriodStatus(dto.semesterId, dto.period);
    if (periodStatus.isLocked) {
      throw new ForbiddenException('Periode input nilai ini sedang dikunci oleh admin');
    }

    const kkmRow = await this.kkmRepo.findOneBy({
      academicYearId: cs.schoolClass.academicYearId,
      subjectId: cs.subjectId,
      gradeNumber: cs.schoolClass.gradeNumber,
    });
    if (!kkmRow) {
      throw new BadRequestException(
        'KKM mata pelajaran untuk tingkat ini wajib diatur sebelum menginput nilai',
      );
    }

    await this.dataSource.transaction(async (manager) => {
      for (const item of dto.entries) {
        const existing = await manager.findOneBy(GradeEntry, {
          semesterId: dto.semesterId,
          classSubjectId: dto.classSubjectId,
          studentId: item.studentId,
          period: dto.period,
        });

        const scoreStr =
          item.score !== undefined && item.score !== null
            ? item.score.toFixed(2)
            : null;
        const note = item.descriptiveNote?.trim() || null;

        if (existing) {
          existing.score = scoreStr;
          existing.descriptiveNote = note;
          existing.enteredBy = actorUserId;
          await manager.save(GradeEntry, existing);
        } else {
          await manager.save(
            GradeEntry,
            manager.create(GradeEntry, {
              semesterId: dto.semesterId,
              classSubjectId: dto.classSubjectId,
              studentId: item.studentId,
              period: dto.period,
              score: scoreStr,
              descriptiveNote: note,
              enteredBy: actorUserId,
            }),
          );
        }
      }
    });

    await this.auditService.record({
      actorUserId,
      action: 'report_card.grades_saved',
      entity: 'grade_entries',
      entityId: `${dto.semesterId}:${dto.classSubjectId}:${dto.period}`,
      meta: { count: dto.entries.length },
    });

    return { savedCount: dto.entries.length };
  }
}
