import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { Not, type DataSource, type Repository } from 'typeorm';
import { AuditService } from '../audit/audit.service.js';
import type { CreateAcademicYearDto } from './dto/create-academic-year.dto.js';
import type { UpdateAcademicYearDto } from './dto/update-academic-year.dto.js';
import { AcademicYear } from './entities/academic-year.entity.js';
import { Semester } from './entities/semester.entity.js';

export interface SemesterView {
  id: string;
  academicYearId: string;
  name: string;
  startsOn: string | null;
  endsOn: string | null;
  isActive: boolean;
}

export interface AcademicYearView {
  id: string;
  name: string;
  startsOn: string;
  endsOn: string;
  isActive: boolean;
  semesters: SemesterView[];
}

interface SemesterRangeInput {
  startsOn: string | null;
  endsOn: string | null;
}

function getTodayIsoJakarta(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function normalizeDateInput(val?: string | null): string | null {
  if (!val) return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function validateSemesterRange(
  label: string,
  range: SemesterRangeInput,
  yearStart: string,
  yearEnd: string,
): void {
  if ((range.startsOn && !range.endsOn) || (!range.startsOn && range.endsOn)) {
    throw new BadRequestException(
      `Tanggal mulai dan selesai ${label} harus diisi keduanya`,
    );
  }
  if (!range.startsOn || !range.endsOn) return;
  if (range.startsOn >= range.endsOn) {
    throw new BadRequestException(
      `Tanggal mulai ${label} harus lebih awal dari tanggal selesai`,
    );
  }
  if (range.startsOn < yearStart || range.endsOn > yearEnd) {
    throw new BadRequestException(
      `Rentang tanggal ${label} harus berada di dalam rentang tahun ajaran`,
    );
  }
}

@Injectable()
export class AcademicYearsService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    @InjectRepository(AcademicYear)
    private readonly yearRepo: Repository<AcademicYear>,
    @InjectRepository(Semester)
    private readonly semesterRepo: Repository<Semester>,
    private readonly auditService: AuditService,
  ) {}

  private toSemesterView(sem: Semester): SemesterView {
    return {
      id: sem.id,
      academicYearId: sem.academicYearId,
      name: sem.name,
      startsOn: sem.startsOn ?? null,
      endsOn: sem.endsOn ?? null,
      isActive: sem.isActive,
    };
  }

  /**
   * Automatically activates the semester (and its parent academic year) whose
   * configured `startsOn..endsOn` range covers today's date (Asia/Jakarta).
   */
  async syncActiveSemesterByDate(actorUserId: string | null = null): Promise<void> {
    const today = getTodayIsoJakarta();
    const matching = await this.semesterRepo
      .createQueryBuilder('s')
      .leftJoinAndSelect('s.academicYear', 'y')
      .where('s.starts_on IS NOT NULL')
      .andWhere('s.ends_on IS NOT NULL')
      .andWhere('s.starts_on <= :today', { today })
      .andWhere('s.ends_on >= :today', { today })
      .orderBy('s.starts_on', 'DESC')
      .getOne();

    if (!matching) return;
    if (matching.isActive && matching.academicYear?.isActive) return;

    await this.dataSource.transaction(async (manager) => {
      const txYearRepo = manager.getRepository(AcademicYear);
      const txSemRepo = manager.getRepository(Semester);

      await txSemRepo.update({ isActive: true }, { isActive: false });
      await txYearRepo.update({ isActive: true }, { isActive: false });
      await txYearRepo.update({ id: matching.academicYearId }, { isActive: true });
      await txSemRepo.update({ id: matching.id }, { isActive: true });
    });

    await this.auditService.record({
      actorUserId,
      action: 'academic.semester_auto_activated',
      entity: 'semesters',
      entityId: matching.id,
      meta: {
        academicYearId: matching.academicYearId,
        name: matching.name,
        today,
      },
    });
  }

  async listAcademicYears(): Promise<AcademicYearView[]> {
    await this.syncActiveSemesterByDate();

    const [years, semesters] = await Promise.all([
      this.yearRepo.find({ order: { startsOn: 'DESC' } }),
      this.semesterRepo.find({ order: { name: 'ASC' } }),
    ]);

    const semMap = new Map<string, SemesterView[]>();
    for (const sem of semesters) {
      const list = semMap.get(sem.academicYearId) ?? [];
      list.push(this.toSemesterView(sem));
      semMap.set(sem.academicYearId, list);
    }

    return years.map((y) => ({
      id: y.id,
      name: y.name,
      startsOn: y.startsOn,
      endsOn: y.endsOn,
      isActive: y.isActive,
      semesters: semMap.get(y.id) ?? [],
    }));
  }

  private parseAndValidateDates(input: {
    ganjilStartsOn: string;
    ganjilEndsOn: string;
    genapStartsOn: string;
    genapEndsOn: string;
  }): {
    startsOn: string;
    endsOn: string;
    ganjil: SemesterRangeInput;
    genap: SemesterRangeInput;
  } {
    const ganjil: SemesterRangeInput = {
      startsOn: normalizeDateInput(input.ganjilStartsOn),
      endsOn: normalizeDateInput(input.ganjilEndsOn),
    };
    const genap: SemesterRangeInput = {
      startsOn: normalizeDateInput(input.genapStartsOn),
      endsOn: normalizeDateInput(input.genapEndsOn),
    };

    if (!ganjil.startsOn || !ganjil.endsOn || !genap.startsOn || !genap.endsOn) {
      throw new BadRequestException(
        'Tanggal mulai dan selesai Semester Ganjil dan Genap wajib diisi',
      );
    }

    const startsOn = ganjil.startsOn;
    const endsOn = genap.endsOn;

    validateSemesterRange('Semester Ganjil', ganjil, startsOn, endsOn);
    validateSemesterRange('Semester Genap', genap, startsOn, endsOn);

    if (ganjil.endsOn >= genap.startsOn) {
      throw new BadRequestException(
        'Semester Genap harus dimulai setelah Semester Ganjil selesai',
      );
    }

    return { startsOn, endsOn, ganjil, genap };
  }

  async createAcademicYear(
    dto: CreateAcademicYearDto,
    actorUserId: string,
  ): Promise<AcademicYearView> {
    const name = dto.name.trim();
    if (!name) {
      throw new BadRequestException('Nama tahun ajaran wajib diisi');
    }
    const { startsOn, endsOn, ganjil: ganjilRange, genap: genapRange } =
      this.parseAndValidateDates(dto);

    const existing = await this.yearRepo.findOneBy({ name });
    if (existing) {
      throw new ConflictException(`Tahun ajaran "${name}" sudah ada`);
    }

    const activate = dto.activate === true;

    const created = await this.dataSource.transaction(async (manager) => {
      const txYearRepo = manager.getRepository(AcademicYear);
      const txSemRepo = manager.getRepository(Semester);

      if (activate) {
        await txSemRepo.update({ isActive: true }, { isActive: false });
        await txYearRepo.update({ isActive: true }, { isActive: false });
      }

      const year = await txYearRepo.save(
        txYearRepo.create({
          name,
          startsOn,
          endsOn,
          isActive: activate,
        }),
      );

      const ganjil = await txSemRepo.save(
        txSemRepo.create({
          academicYearId: year.id,
          name: 'Ganjil',
          startsOn: ganjilRange.startsOn,
          endsOn: ganjilRange.endsOn,
          isActive: activate,
        }),
      );
      const genap = await txSemRepo.save(
        txSemRepo.create({
          academicYearId: year.id,
          name: 'Genap',
          startsOn: genapRange.startsOn,
          endsOn: genapRange.endsOn,
          isActive: false,
        }),
      );

      return { year, semesters: [ganjil, genap] };
    });

    await this.auditService.record({
      actorUserId,
      action: 'academic.year_created',
      entity: 'academic_years',
      entityId: created.year.id,
      meta: { name: created.year.name, activate },
    });

    await this.syncActiveSemesterByDate(actorUserId);
    const refreshed = await this.yearRepo.findOneBy({ id: created.year.id });
    const refreshedSemesters = await this.semesterRepo.find({
      where: { academicYearId: created.year.id },
      order: { name: 'ASC' },
    });

    return {
      id: created.year.id,
      name: created.year.name,
      startsOn: created.year.startsOn,
      endsOn: created.year.endsOn,
      isActive: refreshed?.isActive ?? created.year.isActive,
      semesters: refreshedSemesters.map((s) => this.toSemesterView(s)),
    };
  }

  async updateAcademicYear(
    yearId: string,
    dto: UpdateAcademicYearDto,
    actorUserId: string,
  ): Promise<AcademicYearView> {
    const target = await this.yearRepo.findOneBy({ id: yearId });
    if (!target) {
      throw new NotFoundException('Tahun ajaran tidak ditemukan');
    }

    const name = dto.name.trim();
    if (!name) {
      throw new BadRequestException('Nama tahun ajaran wajib diisi');
    }
    const { startsOn, endsOn, ganjil: ganjilRange, genap: genapRange } =
      this.parseAndValidateDates(dto);

    const duplicate = await this.yearRepo.findOneBy({ name, id: Not(yearId) });
    if (duplicate) {
      throw new ConflictException(`Tahun ajaran "${name}" sudah ada`);
    }

    await this.dataSource.transaction(async (manager) => {
      const txYearRepo = manager.getRepository(AcademicYear);
      const txSemRepo = manager.getRepository(Semester);

      await txYearRepo.update(
        { id: yearId },
        { name, startsOn, endsOn },
      );

      const upsertSemRange = async (semName: 'Ganjil' | 'Genap', range: SemesterRangeInput) => {
        const sem = await txSemRepo.findOneBy({ academicYearId: yearId, name: semName });
        if (sem) {
          await txSemRepo.update(
            { id: sem.id },
            { startsOn: range.startsOn, endsOn: range.endsOn },
          );
        } else {
          await txSemRepo.save(
            txSemRepo.create({
              academicYearId: yearId,
              name: semName,
              startsOn: range.startsOn,
              endsOn: range.endsOn,
              isActive: false,
            }),
          );
        }
      };

      await upsertSemRange('Ganjil', ganjilRange);
      await upsertSemRange('Genap', genapRange);
    });

    await this.auditService.record({
      actorUserId,
      action: 'academic.year_updated',
      entity: 'academic_years',
      entityId: yearId,
      meta: { name, startsOn, endsOn },
    });

    await this.syncActiveSemesterByDate(actorUserId);

    const [updatedYear, updatedSemesters] = await Promise.all([
      this.yearRepo.findOneByOrFail({ id: yearId }),
      this.semesterRepo.find({ where: { academicYearId: yearId }, order: { name: 'ASC' } }),
    ]);

    return {
      id: updatedYear.id,
      name: updatedYear.name,
      startsOn: updatedYear.startsOn,
      endsOn: updatedYear.endsOn,
      isActive: updatedYear.isActive,
      semesters: updatedSemesters.map((s) => this.toSemesterView(s)),
    };
  }

  async activateAcademicYear(yearId: string, actorUserId: string): Promise<void> {
    const target = await this.yearRepo.findOneBy({ id: yearId });
    if (!target) {
      throw new NotFoundException('Tahun ajaran tidak ditemukan');
    }

    await this.dataSource.transaction(async (manager) => {
      const txYearRepo = manager.getRepository(AcademicYear);
      const txSemRepo = manager.getRepository(Semester);

      await txSemRepo.update({ isActive: true }, { isActive: false });
      await txYearRepo.update({ isActive: true }, { isActive: false });
      await txYearRepo.update({ id: yearId }, { isActive: true });

      const ganjil = await txSemRepo.findOneBy({
        academicYearId: yearId,
        name: 'Ganjil',
      });
      if (ganjil) {
        await txSemRepo.update({ id: ganjil.id }, { isActive: true });
      }
    });

    await this.auditService.record({
      actorUserId,
      action: 'academic.year_activated',
      entity: 'academic_years',
      entityId: yearId,
      meta: { name: target.name },
    });
  }

  async activateSemester(semesterId: string, actorUserId: string): Promise<void> {
    const target = await this.semesterRepo.findOneBy({ id: semesterId });
    if (!target) {
      throw new NotFoundException('Semester tidak ditemukan');
    }

    await this.dataSource.transaction(async (manager) => {
      const txYearRepo = manager.getRepository(AcademicYear);
      const txSemRepo = manager.getRepository(Semester);

      await txSemRepo.update({ isActive: true }, { isActive: false });
      await txYearRepo.update({ isActive: true }, { isActive: false });
      await txYearRepo.update({ id: target.academicYearId }, { isActive: true });
      await txSemRepo.update({ id: semesterId }, { isActive: true });
    });

    await this.auditService.record({
      actorUserId,
      action: 'academic.semester_activated',
      entity: 'semesters',
      entityId: semesterId,
      meta: { academicYearId: target.academicYearId, name: target.name },
    });
  }
}
