import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { AcademicGuardiansService } from '../academic/academic-guardians.service.js';
import { AcademicPeopleService } from '../academic/academic-people.service.js';
import { AcademicYear } from '../academic/entities/academic-year.entity.js';
import { SchoolClass } from '../academic/entities/school-class.entity.js';
import type { StudentGender } from '../academic/entities/student.entity.js';
import { AuditService } from '../audit/audit.service.js';
import { User } from '../users/entities/user.entity.js';
import { parseCsvBuffer } from './csv-parser.js';
import {
  ImportBatch,
  type ImportEntityType,
  type ImportRowError,
} from './entities/import-batch.entity.js';

export interface UploadedCsvFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface PreviewRowView {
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
  rows: PreviewRowView[];
}

export interface ImportedCredentialView {
  loginId: string;
  fullName: string;
  temporaryPassword: string;
  entityType: ImportEntityType;
}

export interface ImportBatchView {
  id: string;
  entityType: ImportEntityType;
  fileName: string;
  totalRows: number;
  createdRows: number;
  skippedRows: number;
  failedRows: number;
  errorReport: ImportRowError[];
  importedByName: string | null;
  createdAt: string;
}

const MAX_ROWS = 2000;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const TEMPLATES: Record<ImportEntityType, string> = {
  students:
    'nis,nama_lengkap,jenis_kelamin,tanggal_lahir,nama_kelas\n2026001,Aisyah Putri,P,2019-05-12,1A\n2026002,Bima Pratama,L,2019-08-04,1A\n',
  teachers:
    'id_guru,nama_lengkap\nGR-101,Siti Rahmawati S.Pd\nGR-102,Budi Santoso S.Pd\n',
  guardians:
    'nama_lengkap,no_hp,nis_murid,hubungan\nAhmad Wijaya,081234567890,2026001,Ayah\nRina Sari,081298765432,2026002,Ibu\n',
};

@Injectable()
export class ImportsService {
  constructor(
    @InjectRepository(ImportBatch)
    private readonly batchRepo: Repository<ImportBatch>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(AcademicYear)
    private readonly yearRepo: Repository<AcademicYear>,
    @InjectRepository(SchoolClass)
    private readonly classRepo: Repository<SchoolClass>,
    private readonly peopleService: AcademicPeopleService,
    private readonly guardiansService: AcademicGuardiansService,
    private readonly auditService: AuditService,
  ) {}

  parseEntityType(raw: string): ImportEntityType {
    if (raw === 'students' || raw === 'teachers' || raw === 'guardians') {
      return raw;
    }
    throw new BadRequestException(
      'Jenis impor harus students, teachers, atau guardians',
    );
  }

  getTemplateCsv(entityType: ImportEntityType): {
    fileName: string;
    content: string;
  } {
    return {
      fileName: `template-${entityType}.csv`,
      content: TEMPLATES[entityType],
    };
  }

  async listBatches(): Promise<ImportBatchView[]> {
    const batches = await this.batchRepo.find({
      relations: { importer: true },
      order: { createdAt: 'DESC' },
      take: 30,
    });
    return batches.map((b) => ({
      id: b.id,
      entityType: b.entityType,
      fileName: b.fileName,
      totalRows: b.totalRows,
      createdRows: b.createdRows,
      skippedRows: b.skippedRows,
      failedRows: b.failedRows,
      errorReport: b.errorReport,
      importedByName: b.importer?.fullName ?? null,
      createdAt: b.createdAt.toISOString(),
    }));
  }

  private async loadLookupMaps(): Promise<{
    existingLoginIds: Set<string>;
    studentIdByNis: Map<string, string>;
    classIdByName: Map<string, string>;
  }> {
    const [users, activeYear, classes] = await Promise.all([
      this.userRepo.find({ select: { id: true, loginId: true, userType: true } }),
      this.yearRepo.findOneBy({ isActive: true }),
      this.classRepo.find(),
    ]);

    const existingLoginIds = new Set<string>();
    const studentIdByNis = new Map<string, string>();
    for (const u of users) {
      const key = u.loginId.toLowerCase();
      existingLoginIds.add(key);
      if (u.userType === 'student') {
        studentIdByNis.set(key, u.id);
      }
    }

    const scopedClasses = activeYear
      ? classes.filter((c) => c.academicYearId === activeYear.id)
      : classes;
    const classIdByName = new Map<string, string>();
    for (const c of scopedClasses) {
      classIdByName.set(c.name.trim().toLowerCase(), c.id);
    }

    return { existingLoginIds, studentIdByNis, classIdByName };
  }

  private ensureFileValid(file: UploadedCsvFile | undefined): UploadedCsvFile {
    if (!file || !file.buffer || file.size === 0) {
      throw new BadRequestException('File CSV wajib dipilih');
    }
    return file;
  }

  async previewCsv(
    entityType: ImportEntityType,
    rawFile: UploadedCsvFile | undefined,
  ): Promise<ImportPreviewResult> {
    const file = this.ensureFileValid(rawFile);
    const parsed = parseCsvBuffer(file.buffer);
    if (parsed.rows.length === 0) {
      throw new BadRequestException('File CSV tidak berisi baris data');
    }
    if (parsed.rows.length > MAX_ROWS) {
      throw new BadRequestException(`Maksimal ${MAX_ROWS} baris per file CSV`);
    }

    const { existingLoginIds, studentIdByNis, classIdByName } =
      await this.loadLookupMaps();
    const seenKeys = new Set<string>();
    const rows: PreviewRowView[] = [];

    for (const row of parsed.rows) {
      if (entityType === 'students') {
        const nis = (row.values.nis ?? '').toUpperCase();
        const fullName = row.values.nama_lengkap ?? '';
        const genderRaw = (row.values.jenis_kelamin ?? '').toUpperCase();
        const birthDate = row.values.tanggal_lahir ?? '';
        const className = row.values.nama_kelas ?? '';

        if (!nis || !fullName) {
          rows.push({
            rowNumber: row.rowNumber,
            status: 'error',
            message: 'Kolom nis dan nama_lengkap wajib diisi',
            data: row.values,
          });
          continue;
        }
        if (genderRaw && genderRaw !== 'L' && genderRaw !== 'P') {
          rows.push({
            rowNumber: row.rowNumber,
            status: 'error',
            message: 'jenis_kelamin harus L, P, atau kosong',
            data: row.values,
          });
          continue;
        }
        if (birthDate && !ISO_DATE_RE.test(birthDate)) {
          rows.push({
            rowNumber: row.rowNumber,
            status: 'error',
            message: 'tanggal_lahir harus berformat YYYY-MM-DD',
            data: row.values,
          });
          continue;
        }
        if (className && !classIdByName.has(className.toLowerCase())) {
          rows.push({
            rowNumber: row.rowNumber,
            status: 'error',
            message: `Kelas "${className}" tidak ditemukan pada tahun ajaran aktif`,
            data: row.values,
          });
          continue;
        }
        const key = nis.toLowerCase();
        if (existingLoginIds.has(key) || seenKeys.has(key)) {
          rows.push({
            rowNumber: row.rowNumber,
            status: 'skip',
            message: `NIS "${nis}" sudah terdaftar (dilewati agar tidak ganda)`,
            data: row.values,
          });
          continue;
        }
        seenKeys.add(key);
        rows.push({
          rowNumber: row.rowNumber,
          status: 'valid',
          message: 'Siap diimpor',
          data: row.values,
        });
      } else if (entityType === 'teachers') {
        const idGuru = (row.values.id_guru ?? '').toUpperCase();
        const fullName = row.values.nama_lengkap ?? '';
        if (!idGuru || !fullName) {
          rows.push({
            rowNumber: row.rowNumber,
            status: 'error',
            message: 'Kolom id_guru dan nama_lengkap wajib diisi',
            data: row.values,
          });
          continue;
        }
        const key = idGuru.toLowerCase();
        if (existingLoginIds.has(key) || seenKeys.has(key)) {
          rows.push({
            rowNumber: row.rowNumber,
            status: 'skip',
            message: `ID guru "${idGuru}" sudah terdaftar (dilewati)`,
            data: row.values,
          });
          continue;
        }
        seenKeys.add(key);
        rows.push({
          rowNumber: row.rowNumber,
          status: 'valid',
          message: 'Siap diimpor',
          data: row.values,
        });
      } else {
        const fullName = row.values.nama_lengkap ?? '';
        const nisMurid = (row.values.nis_murid ?? '').toUpperCase();
        if (!fullName) {
          rows.push({
            rowNumber: row.rowNumber,
            status: 'error',
            message: 'Kolom nama_lengkap wajib diisi',
            data: row.values,
          });
          continue;
        }
        if (nisMurid && !studentIdByNis.has(nisMurid.toLowerCase())) {
          rows.push({
            rowNumber: row.rowNumber,
            status: 'error',
            message: `Murid dengan NIS "${nisMurid}" belum terdaftar`,
            data: row.values,
          });
          continue;
        }
        rows.push({
          rowNumber: row.rowNumber,
          status: 'valid',
          message: 'Siap dibuatkan akun W-XXXXXX',
          data: row.values,
        });
      }
    }

    return {
      entityType,
      fileName: file.originalname || `${entityType}.csv`,
      totalRows: rows.length,
      validCount: rows.filter((r) => r.status === 'valid').length,
      skipCount: rows.filter((r) => r.status === 'skip').length,
      errorCount: rows.filter((r) => r.status === 'error').length,
      rows,
    };
  }

  async commitCsv(
    entityType: ImportEntityType,
    rawFile: UploadedCsvFile | undefined,
    actorUserId: string,
  ): Promise<{ batch: ImportBatchView; credentials: ImportedCredentialView[] }> {
    const preview = await this.previewCsv(entityType, rawFile);
    const { studentIdByNis, classIdByName } = await this.loadLookupMaps();

    let createdRows = 0;
    let skippedRows = preview.skipCount;
    const errorReport: ImportRowError[] = preview.rows
      .filter((r) => r.status === 'error')
      .map((r) => ({ rowNumber: r.rowNumber, message: r.message }));
    const credentials: ImportedCredentialView[] = [];

    for (const row of preview.rows) {
      if (row.status !== 'valid') continue;
      try {
        if (entityType === 'students') {
          const genderRaw = (row.data.jenis_kelamin ?? '').toUpperCase();
          const className = (row.data.nama_kelas ?? '').toLowerCase();
          const res = await this.peopleService.createStudent(
            {
              loginId: row.data.nis ?? '',
              fullName: row.data.nama_lengkap ?? '',
              gender: (genderRaw === 'L' || genderRaw === 'P'
                ? genderRaw
                : undefined) as StudentGender | undefined,
              birthDate: row.data.tanggal_lahir || undefined,
              classId: className ? classIdByName.get(className) : undefined,
            },
            actorUserId,
          );
          createdRows += 1;
          credentials.push({
            loginId: res.student.loginId,
            fullName: res.student.fullName,
            temporaryPassword: res.temporaryPassword,
            entityType,
          });
        } else if (entityType === 'teachers') {
          const res = await this.peopleService.createTeacher(
            {
              loginId: row.data.id_guru ?? '',
              fullName: row.data.nama_lengkap ?? '',
            },
            actorUserId,
          );
          createdRows += 1;
          credentials.push({
            loginId: res.teacher.loginId,
            fullName: res.teacher.fullName,
            temporaryPassword: res.temporaryPassword,
            entityType,
          });
        } else {
          const nisMurid = (row.data.nis_murid ?? '').toLowerCase();
          const res = await this.guardiansService.createGuardian(
            {
              fullName: row.data.nama_lengkap ?? '',
              phone: row.data.no_hp || undefined,
              studentId: nisMurid ? studentIdByNis.get(nisMurid) : undefined,
              relation: row.data.hubungan || 'Wali',
            },
            actorUserId,
          );
          createdRows += 1;
          credentials.push({
            loginId: res.guardian.loginId,
            fullName: res.guardian.fullName,
            temporaryPassword: res.temporaryPassword,
            entityType,
          });
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menyimpan baris';
        if (msg.includes('sudah terdaftar')) {
          skippedRows += 1;
        } else {
          errorReport.push({ rowNumber: row.rowNumber, message: msg });
        }
      }
    }

    const savedBatch = await this.batchRepo.save(
      this.batchRepo.create({
        entityType,
        fileName: preview.fileName,
        totalRows: preview.totalRows,
        createdRows,
        skippedRows,
        failedRows: errorReport.length,
        errorReport,
        importedBy: actorUserId,
      }),
    );

    await this.auditService.record({
      actorUserId,
      action: 'imports.csv_committed',
      entity: 'import_batches',
      entityId: savedBatch.id,
      meta: {
        entityType,
        fileName: savedBatch.fileName,
        totalRows: savedBatch.totalRows,
        createdRows,
        skippedRows,
        failedRows: errorReport.length,
      },
    });

    const importer = await this.userRepo.findOneBy({ id: actorUserId });

    return {
      batch: {
        id: savedBatch.id,
        entityType: savedBatch.entityType,
        fileName: savedBatch.fileName,
        totalRows: savedBatch.totalRows,
        createdRows: savedBatch.createdRows,
        skippedRows: savedBatch.skippedRows,
        failedRows: savedBatch.failedRows,
        errorReport: savedBatch.errorReport,
        importedByName: importer?.fullName ?? null,
        createdAt: savedBatch.createdAt.toISOString(),
      },
      credentials,
    };
  }
}
