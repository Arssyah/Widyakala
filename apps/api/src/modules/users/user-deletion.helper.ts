import { existsSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import type { EntityManager } from 'typeorm';

export interface UserRelatedDataSummary {
  classEnrollments: number;
  guardianLinks: number;
  homeroomClasses: number;
  teachingAssignments: number;
  attendanceRecords: number;
  attendanceExcuseFiles: number;
  gradeEntries: number;
  reportCards: number;
}

interface RelatedCountsRow {
  class_enrollments: number;
  guardian_links: number;
  homeroom_classes: number;
  teaching_assignments: number;
  attendance_records: number;
  attendance_excuse_files: number;
  grade_entries: number;
  report_cards: number;
}

interface StoragePathRow {
  storage_path: string;
}

/**
 * Mengumpulkan ringkasan data terkait akun sebelum dihapus permanen agar
 * tersimpan di log audit (sekaligus dasar alur persetujuan Kepala Sekolah
 * saat sistem masuk tahap produksi).
 */
export async function collectUserDeletionSnapshot(
  manager: EntityManager,
  userId: string,
): Promise<{
  relatedDataSummary: UserRelatedDataSummary;
  excuseStoragePaths: string[];
}> {
  const [countsRows, fileRows] = await Promise.all([
    manager.query<RelatedCountsRow[]>(
      `SELECT
        (SELECT COUNT(*)::int FROM academic.class_students WHERE student_id = $1) AS class_enrollments,
        (SELECT COUNT(*)::int FROM academic.student_guardians WHERE student_id = $1 OR guardian_id = $1) AS guardian_links,
        (SELECT COUNT(*)::int FROM academic.classes WHERE homeroom_teacher_id = $1) AS homeroom_classes,
        (SELECT COUNT(*)::int FROM academic.class_subjects WHERE teacher_id = $1) AS teaching_assignments,
        (SELECT COUNT(*)::int FROM attendance.attendance_records WHERE student_id = $1) AS attendance_records,
        (SELECT COUNT(*)::int FROM attendance.attendance_excuse_files f INNER JOIN attendance.attendance_records r ON r.id = f.attendance_record_id WHERE r.student_id = $1) AS attendance_excuse_files,
        (SELECT COUNT(*)::int FROM report_card.grade_entries WHERE student_id = $1) AS grade_entries,
        (SELECT COUNT(*)::int FROM report_card.report_cards WHERE student_id = $1) AS report_cards`,
      [userId],
    ),
    manager.query<StoragePathRow[]>(
      `SELECT f.storage_path
       FROM attendance.attendance_excuse_files f
       INNER JOIN attendance.attendance_records r ON r.id = f.attendance_record_id
       WHERE r.student_id = $1 AND f.deleted_at IS NULL`,
      [userId],
    ),
  ]);

  const row = countsRows[0];
  return {
    relatedDataSummary: {
      classEnrollments: Number(row?.class_enrollments ?? 0),
      guardianLinks: Number(row?.guardian_links ?? 0),
      homeroomClasses: Number(row?.homeroom_classes ?? 0),
      teachingAssignments: Number(row?.teaching_assignments ?? 0),
      attendanceRecords: Number(row?.attendance_records ?? 0),
      attendanceExcuseFiles: Number(row?.attendance_excuse_files ?? 0),
      gradeEntries: Number(row?.grade_entries ?? 0),
      reportCards: Number(row?.report_cards ?? 0),
    },
    excuseStoragePaths: fileRows.map((item) => item.storage_path),
  };
}

function resolveExcuseStorageRoot(): string {
  const custom = process.env.EXCUSE_STORAGE_DIR?.trim();
  if (custom) {
    return path.resolve(custom);
  }
  return path.resolve(process.cwd(), '../../data/excuses');
}

/**
 * Menghapus file fisik surat sakit/izin di disk setelah baris DB terhapus.
 * Bersifat best-effort agar file yang sudah hilang tidak menggagalkan operasi.
 */
export function cleanupExcuseFilesOnDisk(storagePaths: string[]): void {
  if (storagePaths.length === 0) {
    return;
  }

  const rootDir = resolveExcuseStorageRoot();
  for (const storagePath of storagePaths) {
    const fullPath = path.resolve(rootDir, storagePath);
    const rel = path.relative(rootDir, fullPath);
    if (rel.startsWith('..') || path.isAbsolute(rel)) {
      continue;
    }
    try {
      if (existsSync(fullPath)) {
        unlinkSync(fullPath);
      }
    } catch {
      // Abaikan kegagalan I/O parsial setelah transaksi DB selesai.
    }
  }
}
