import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, In, IsNull, type Repository } from 'typeorm';
import type { TenantConfig } from '../../config/tenant.config.js';
import { ClassStudent } from '../academic/entities/class-student.entity.js';
import { ClassSubject } from '../academic/entities/class-subject.entity.js';
import { SchoolClass } from '../academic/entities/school-class.entity.js';
import { Semester } from '../academic/entities/semester.entity.js';
import { StudentGuardian } from '../academic/entities/student-guardian.entity.js';
import { UserRole } from '../access/entities/user-role.entity.js';
import { AttendanceRecord } from '../attendance/entities/attendance-record.entity.js';
import { AuditService } from '../audit/audit.service.js';
import type { AuthenticatedUser } from '../auth/auth.types.js';
import { BookLoan } from '../library/entities/book-loan.entity.js';
import { ReadingLog } from '../library/entities/reading-log.entity.js';
import type {
  FinalizeClassReportsDto,
  SaveHomeroomNoteDto,
} from './dto/report-card.dto.js';
import { GradeEntry } from './entities/grade-entry.entity.js';
import type { ReportPeriod } from './entities/grading-period.entity.js';
import {
  ReportCard,
  type ReportCardSnapshot,
  type ReportCardStatus,
} from './entities/report-card.entity.js';
import { SubjectKkm } from './entities/subject-kkm.entity.js';
import {
  computeClassAndGradeRankings,
  type RankCandidate,
} from './ranking.util.js';

export interface ClassReportSummaryRow {
  studentId: string;
  loginId: string;
  fullName: string;
  totalScore: number;
  averageScore: number;
  alpaCount: number;
  libraryActivityCount: number;
  classRank: number;
  classTotal: number;
  gradeRank: number;
  gradeTotal: number;
  homeroomNote: string | null;
  status: ReportCardStatus;
  finalizedAt: string | null;
}

const STAFF_ROLES = new Set(['admin', 'guru', 'wali_kelas', 'kepala_sekolah']);

@Injectable()
export class ReportCardService {
  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(ReportCard)
    private readonly reportCardRepo: Repository<ReportCard>,
    @InjectRepository(GradeEntry)
    private readonly gradeRepo: Repository<GradeEntry>,
    @InjectRepository(SubjectKkm)
    private readonly kkmRepo: Repository<SubjectKkm>,
    @InjectRepository(ClassSubject)
    private readonly classSubjectRepo: Repository<ClassSubject>,
    @InjectRepository(ClassStudent)
    private readonly classStudentRepo: Repository<ClassStudent>,
    @InjectRepository(SchoolClass)
    private readonly classRepo: Repository<SchoolClass>,
    @InjectRepository(Semester)
    private readonly semesterRepo: Repository<Semester>,
    @InjectRepository(AttendanceRecord)
    private readonly attendanceRepo: Repository<AttendanceRecord>,
    @InjectRepository(BookLoan)
    private readonly bookLoanRepo: Repository<BookLoan>,
    @InjectRepository(ReadingLog)
    private readonly readingLogRepo: Repository<ReadingLog>,
    @InjectRepository(StudentGuardian)
    private readonly studentGuardianRepo: Repository<StudentGuardian>,
    @InjectRepository(UserRole)
    private readonly userRoleRepo: Repository<UserRole>,
    private readonly auditService: AuditService,
  ) {}

  private shouldShowRanking(): boolean {
    const tenant = this.configService.get<TenantConfig>('tenant');
    return tenant?.reportCard?.showRanking ?? true;
  }

  private async loadGradeScopeData(
    semesterId: string,
    classId: string,
    period: ReportPeriod,
  ) {
    const [semester, targetClass] = await Promise.all([
      this.semesterRepo.findOne({
        where: { id: semesterId },
        relations: { academicYear: true },
      }),
      this.classRepo.findOne({
        where: { id: classId },
        relations: { homeroomTeacher: true },
      }),
    ]);

    if (!semester) throw new NotFoundException('Semester tidak ditemukan');
    if (!targetClass) throw new NotFoundException('Kelas tidak ditemukan');

    const parallelClasses = await this.classRepo.findBy({
      academicYearId: targetClass.academicYearId,
      gradeNumber: targetClass.gradeNumber,
    });
    const parallelClassIds = parallelClasses.map((c) => c.id);

    const [rosters, allClassSubjects, kkmRows] = await Promise.all([
      this.classStudentRepo.find({
        where: { classId: In(parallelClassIds), leftOn: IsNull() },
        relations: { student: { user: true } },
      }),
      this.classSubjectRepo.find({
        where: { classId: In(parallelClassIds) },
        relations: { subject: true },
      }),
      this.kkmRepo.findBy({
        academicYearId: targetClass.academicYearId,
        gradeNumber: targetClass.gradeNumber,
      }),
    ]);

    const studentIds = rosters.map((r) => r.studentId);
    const classSubjectIds = allClassSubjects.map((cs) => cs.id);

    const [grades, attendanceRows, reportCards, loanRows, readingRows] =
      await Promise.all([
        studentIds.length > 0 && classSubjectIds.length > 0
          ? this.gradeRepo.find({
              where: {
                semesterId,
                period,
                studentId: In(studentIds),
                classSubjectId: In(classSubjectIds),
              },
            })
          : [],
        studentIds.length > 0
          ? this.attendanceRepo.find({
              where: {
                studentId: In(studentIds),
                date: Between(
                  semester.academicYear.startsOn,
                  semester.academicYear.endsOn,
                ),
              },
            })
          : [],
        studentIds.length > 0
          ? this.reportCardRepo.find({
              where: { semesterId, period, studentId: In(studentIds) },
            })
          : [],
        studentIds.length > 0
          ? this.bookLoanRepo.find({
              where: {
                borrowerUserId: In(studentIds),
                borrowedOn: Between(
                  semester.academicYear.startsOn,
                  semester.academicYear.endsOn,
                ),
              },
            })
          : [],
        studentIds.length > 0
          ? this.readingLogRepo.find({
              where: {
                studentId: In(studentIds),
                readOn: Between(
                  semester.academicYear.startsOn,
                  semester.academicYear.endsOn,
                ),
              },
            })
          : [],
      ]);

    const libraryActivityByStudent = new Map<string, number>();
    for (const loan of loanRows) {
      libraryActivityByStudent.set(
        loan.borrowerUserId,
        (libraryActivityByStudent.get(loan.borrowerUserId) ?? 0) + 1,
      );
    }
    for (const log of readingRows) {
      libraryActivityByStudent.set(
        log.studentId,
        (libraryActivityByStudent.get(log.studentId) ?? 0) + 1,
      );
    }

    const attendanceByStudent = new Map<
      string,
      { hadir: number; sakit: number; izin: number; alpa: number }
    >();
    for (const sid of studentIds) {
      attendanceByStudent.set(sid, { hadir: 0, sakit: 0, izin: 0, alpa: 0 });
    }
    for (const a of attendanceRows) {
      const bucket = attendanceByStudent.get(a.studentId);
      if (bucket) bucket[a.status] += 1;
    }

    const gradesByStudent = new Map<string, GradeEntry[]>();
    for (const g of grades) {
      const list = gradesByStudent.get(g.studentId) ?? [];
      list.push(g);
      gradesByStudent.set(g.studentId, list);
    }

    const candidates: RankCandidate[] = rosters.map((r) => {
      const studentGrades = gradesByStudent.get(r.studentId) ?? [];
      const totalScore = Number(
        studentGrades
          .reduce((sum, g) => sum + (g.score !== null ? Number(g.score) : 0), 0)
          .toFixed(2),
      );
      const alpaCount = attendanceByStudent.get(r.studentId)?.alpa ?? 0;
      return {
        studentId: r.studentId,
        classId: r.classId,
        totalScore,
        alpaCount,
        libraryActivityCount: libraryActivityByStudent.get(r.studentId) ?? 0,
      };
    });

    const rankings = computeClassAndGradeRankings(candidates);
    const kkmBySubject = new Map(kkmRows.map((k) => [k.subjectId, Number(k.kkm)]));
    const reportByStudent = new Map(reportCards.map((rc) => [rc.studentId, rc]));

    return {
      semester,
      targetClass,
      targetRoster: rosters
        .filter((r) => r.classId === classId)
        .sort((a, b) =>
          a.student.user.fullName.localeCompare(b.student.user.fullName),
        ),
      targetClassSubjects: allClassSubjects
        .filter((cs) => cs.classId === classId)
        .sort((a, b) => a.subject.code.localeCompare(b.subject.code)),
      gradesByStudent,
      attendanceByStudent,
      libraryActivityByStudent,
      rankings,
      kkmBySubject,
      reportByStudent,
    };
  }

  async listClassReportCards(
    semesterId: string,
    classId: string,
    period: ReportPeriod,
  ): Promise<{ rows: ClassReportSummaryRow[]; showRanking: boolean }> {
    const scope = await this.loadGradeScopeData(semesterId, classId, period);
    const subjectCount = scope.targetClassSubjects.length;

    const rows: ClassReportSummaryRow[] = scope.targetRoster.map((r) => {
      const studentGrades = scope.gradesByStudent.get(r.studentId) ?? [];
      const scored = studentGrades.filter((g) => g.score !== null);
      const totalScore = Number(
        scored.reduce((sum, g) => sum + Number(g.score), 0).toFixed(2),
      );
      const divisor = subjectCount > 0 ? subjectCount : scored.length || 1;
      const averageScore = Number((totalScore / divisor).toFixed(2));
      const rank = scope.rankings.get(r.studentId)!;
      const rc = scope.reportByStudent.get(r.studentId);

      return {
        studentId: r.studentId,
        loginId: r.student.user.loginId,
        fullName: r.student.user.fullName,
        totalScore,
        averageScore,
        alpaCount: scope.attendanceByStudent.get(r.studentId)?.alpa ?? 0,
        libraryActivityCount: scope.libraryActivityByStudent.get(r.studentId) ?? 0,
        classRank: rank.classRank,
        classTotal: rank.classTotal,
        gradeRank: rank.gradeRank,
        gradeTotal: rank.gradeTotal,
        homeroomNote: rc?.homeroomNote ?? null,
        status: rc?.status ?? 'draft',
        finalizedAt: rc?.finalizedAt ? rc.finalizedAt.toISOString() : null,
      };
    });

    rows.sort((a, b) => a.classRank - b.classRank || a.fullName.localeCompare(b.fullName));
    return { rows, showRanking: this.shouldShowRanking() };
  }

  async saveHomeroomNote(
    dto: SaveHomeroomNoteDto,
    actorUserId: string,
  ): Promise<{ ok: true }> {
    let rc = await this.reportCardRepo.findOneBy({
      semesterId: dto.semesterId,
      studentId: dto.studentId,
      period: dto.period,
    });
    if (rc) {
      rc.homeroomNote = dto.homeroomNote?.trim() || null;
      rc.classId = dto.classId;
    } else {
      rc = this.reportCardRepo.create({
        semesterId: dto.semesterId,
        studentId: dto.studentId,
        classId: dto.classId,
        period: dto.period,
        homeroomNote: dto.homeroomNote?.trim() || null,
        status: 'draft',
      });
    }
    await this.reportCardRepo.save(rc);

    await this.auditService.record({
      actorUserId,
      action: 'report_card.homeroom_note_saved',
      entity: 'report_cards',
      entityId: rc.id,
      meta: { studentId: dto.studentId, period: dto.period },
    });

    return { ok: true };
  }

  async finalizeClassReportCards(
    dto: FinalizeClassReportsDto,
    actorUserId: string,
  ): Promise<{ finalizedCount: number }> {
    const scope = await this.loadGradeScopeData(
      dto.semesterId,
      dto.classId,
      dto.period,
    );
    const now = new Date();
    const showRanking = this.shouldShowRanking();

    for (const r of scope.targetRoster) {
      const studentGrades = scope.gradesByStudent.get(r.studentId) ?? [];
      const gradeByCs = new Map(studentGrades.map((g) => [g.classSubjectId, g]));

      const subjects = scope.targetClassSubjects.map((cs) => {
        const entry = gradeByCs.get(cs.id);
        const kkm = scope.kkmBySubject.get(cs.subjectId) ?? null;
        const score =
          entry?.score !== null && entry?.score !== undefined
            ? Number(entry.score)
            : null;
        return {
          subjectId: cs.subjectId,
          subjectCode: cs.subject.code,
          subjectName: cs.subject.name,
          kkm,
          score,
          passed: score !== null && kkm !== null ? score >= kkm : null,
          descriptiveNote: entry?.descriptiveNote ?? null,
        };
      });

      const totalScore = Number(
        subjects.reduce((sum, s) => sum + (s.score ?? 0), 0).toFixed(2),
      );
      const averageScore =
        subjects.length > 0
          ? Number((totalScore / subjects.length).toFixed(2))
          : 0;
      const attendance = scope.attendanceByStudent.get(r.studentId) ?? {
        hadir: 0,
        sakit: 0,
        izin: 0,
        alpa: 0,
      };
      const rank = scope.rankings.get(r.studentId)!;
      const existing = scope.reportByStudent.get(r.studentId);

      const snapshot: ReportCardSnapshot = {
        academicYearName: scope.semester.academicYear.name,
        semesterName: scope.semester.name,
        period: dto.period,
        className: scope.targetClass.name,
        gradeNumber: scope.targetClass.gradeNumber,
        studentNis: r.student.user.loginId,
        studentName: r.student.user.fullName,
        homeroomTeacherName: scope.targetClass.homeroomTeacher?.fullName ?? null,
        homeroomNote: existing?.homeroomNote ?? null,
        subjects,
        totalScore,
        averageScore,
        attendance,
        showRanking,
        classRank: showRanking ? rank.classRank : null,
        classTotal: rank.classTotal,
        gradeRank: showRanking ? rank.gradeRank : null,
        gradeTotal: rank.gradeTotal,
        finalizedAt: now.toISOString(),
      };

      const record =
        existing ??
        this.reportCardRepo.create({
          semesterId: dto.semesterId,
          studentId: r.studentId,
          classId: dto.classId,
          period: dto.period,
        });
      record.classId = dto.classId;
      record.status = 'final';
      record.finalizedAt = now;
      record.finalizedBy = actorUserId;
      record.snapshot = snapshot;
      await this.reportCardRepo.save(record);
    }

    await this.auditService.record({
      actorUserId,
      action: 'report_card.class_finalized',
      entity: 'report_cards',
      entityId: `${dto.semesterId}:${dto.classId}:${dto.period}`,
      meta: { finalizedCount: scope.targetRoster.length },
    });

    return { finalizedCount: scope.targetRoster.length };
  }

  async getStudentReportCard(
    semesterId: string,
    studentId: string,
    period: ReportPeriod,
    actor: AuthenticatedUser,
  ): Promise<{ status: ReportCardStatus; snapshot: ReportCardSnapshot }> {
    const roles = await this.userRoleRepo.find({
      where: { userId: actor.id },
      relations: { role: true },
    });
    const isStaff = roles.some((r) => STAFF_ROLES.has(r.role.code));
    if (!isStaff && actor.id !== studentId) {
      const link = await this.studentGuardianRepo.findOneBy({
        studentId,
        guardianId: actor.id,
      });
      if (!link) {
        throw new ForbiddenException('Anda tidak berhak melihat raport murid ini');
      }
    }

    const existing = await this.reportCardRepo.findOneBy({
      semesterId,
      studentId,
      period,
    });
    if (existing?.status === 'final' && existing.snapshot) {
      return { status: 'final', snapshot: existing.snapshot };
    }

    const enrollment = await this.classStudentRepo.findOneBy({
      studentId,
      leftOn: IsNull(),
    });
    if (!enrollment) {
      throw new NotFoundException('Murid belum terdaftar pada kelas aktif');
    }

    const scope = await this.loadGradeScopeData(
      semesterId,
      enrollment.classId,
      period,
    );
    const target = scope.targetRoster.find((r) => r.studentId === studentId);
    if (!target) {
      throw new NotFoundException('Data murid tidak ditemukan di kelas');
    }

    const studentGrades = scope.gradesByStudent.get(studentId) ?? [];
    const gradeByCs = new Map(studentGrades.map((g) => [g.classSubjectId, g]));
    const subjects = scope.targetClassSubjects.map((cs) => {
      const entry = gradeByCs.get(cs.id);
      const kkm = scope.kkmBySubject.get(cs.subjectId) ?? null;
      const score =
        entry?.score !== null && entry?.score !== undefined
          ? Number(entry.score)
          : null;
      return {
        subjectId: cs.subjectId,
        subjectCode: cs.subject.code,
        subjectName: cs.subject.name,
        kkm,
        score,
        passed: score !== null && kkm !== null ? score >= kkm : null,
        descriptiveNote: entry?.descriptiveNote ?? null,
      };
    });

    const totalScore = Number(
      subjects.reduce((sum, s) => sum + (s.score ?? 0), 0).toFixed(2),
    );
    const averageScore =
      subjects.length > 0 ? Number((totalScore / subjects.length).toFixed(2)) : 0;
    const rank = scope.rankings.get(studentId)!;
    const showRanking = this.shouldShowRanking();

    return {
      status: 'draft',
      snapshot: {
        academicYearName: scope.semester.academicYear.name,
        semesterName: scope.semester.name,
        period,
        className: scope.targetClass.name,
        gradeNumber: scope.targetClass.gradeNumber,
        studentNis: target.student.user.loginId,
        studentName: target.student.user.fullName,
        homeroomTeacherName: scope.targetClass.homeroomTeacher?.fullName ?? null,
        homeroomNote: existing?.homeroomNote ?? null,
        subjects,
        totalScore,
        averageScore,
        attendance: scope.attendanceByStudent.get(studentId) ?? {
          hadir: 0,
          sakit: 0,
          izin: 0,
          alpa: 0,
        },
        showRanking,
        classRank: showRanking ? rank.classRank : null,
        classTotal: rank.classTotal,
        gradeRank: showRanking ? rank.gradeRank : null,
        gradeTotal: rank.gradeTotal,
        finalizedAt: '',
      },
    };
  }
}
