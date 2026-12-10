export type ReportPeriod = 'mid' | 'final';
export type ReportCardStatus = 'draft' | 'final';

export interface SubjectKkmItem {
  id: string;
  academicYearId: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  gradeNumber: number;
  kkm: number;
}

export interface GradeSheetRow {
  studentId: string;
  loginId: string;
  fullName: string;
  score: number | null;
  descriptiveNote: string | null;
}

export interface GradeSheetData {
  semesterId: string;
  classSubjectId: string;
  period: ReportPeriod;
  kkm: number | null;
  isPeriodLocked: boolean;
  rows: GradeSheetRow[];
}

export interface ClassReportSummaryRow {
  studentId: string;
  loginId: string;
  fullName: string;
  totalScore: number;
  averageScore: number;
  alpaCount: number;
  classRank: number;
  classTotal: number;
  gradeRank: number;
  gradeTotal: number;
  homeroomNote: string | null;
  status: ReportCardStatus;
  finalizedAt: string | null;
}

export interface ReportCardSnapshotSubject {
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  kkm: number | null;
  score: number | null;
  passed: boolean | null;
  descriptiveNote: string | null;
}

export interface ReportCardSnapshot {
  academicYearName: string;
  semesterName: string;
  period: ReportPeriod;
  className: string;
  gradeNumber: number;
  studentNis: string;
  studentName: string;
  homeroomTeacherName: string | null;
  homeroomNote: string | null;
  subjects: ReportCardSnapshotSubject[];
  totalScore: number;
  averageScore: number;
  attendance: {
    hadir: number;
    sakit: number;
    izin: number;
    alpa: number;
  };
  showRanking: boolean;
  classRank: number | null;
  classTotal: number;
  gradeRank: number | null;
  gradeTotal: number;
  finalizedAt: string;
}
