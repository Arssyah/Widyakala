export type AttendanceStatus = 'hadir' | 'sakit' | 'izin' | 'alpa';
export type ExcuseStatus = 'none' | 'submitted' | 'approved' | 'rejected';

export interface ExcuseFileItem {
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
  latestFile: ExcuseFileItem | null;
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
  latestFile: ExcuseFileItem | null;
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
