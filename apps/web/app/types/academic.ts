export interface SemesterItem {
  id: string;
  academicYearId: string;
  name: string;
  startsOn: string | null;
  endsOn: string | null;
  isActive: boolean;
}

export interface AcademicYearItem {
  id: string;
  name: string;
  startsOn: string;
  endsOn: string;
  isActive: boolean;
  semesters: SemesterItem[];
}

export interface SubjectItem {
  id: string;
  code: string;
  name: string;
  levelCode: string;
}

export interface TeacherOption {
  id: string;
  loginId: string;
  fullName: string;
}

export interface SchoolClassItem {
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

export interface ClassSubjectItem {
  id: string;
  classId: string;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  teacherId: string | null;
  teacherName: string | null;
}

export type StudentGender = 'L' | 'P';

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

export interface ClassRosterItem {
  enrollmentId: string;
  studentId: string;
  loginId: string;
  fullName: string;
  gender: StudentGender | null;
  joinedOn: string;
}

export type ImportEntityType = 'students' | 'teachers' | 'guardians';

export interface ImportPreviewRow {
  rowNumber: number;
  status: 'valid' | 'skip' | 'error';
  message: string;
  data: Record<string, string>;
}

export interface ImportPreviewResult {
  entityType: ImportEntityType;
  fileName: string;
  totalRows: number;
  validCount: number;
  skipCount: number;
  errorCount: number;
  rows: ImportPreviewRow[];
}

export interface ImportedCredentialItem {
  loginId: string;
  fullName: string;
  temporaryPassword: string;
  entityType: ImportEntityType;
}

export interface ImportBatchItem {
  id: string;
  entityType: ImportEntityType;
  fileName: string;
  totalRows: number;
  createdRows: number;
  skippedRows: number;
  failedRows: number;
  errorReport: Array<{ rowNumber: number; message: string }>;
  importedByName: string | null;
  createdAt: string;
}
