import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import type { DataSource, Repository } from 'typeorm';
import { AuditService } from '../audit/audit.service.js';
import type { CreateAcademicYearDto } from './dto/create-academic-year.dto.js';
import { AcademicYear } from './entities/academic-year.entity.js';
import { Semester } from './entities/semester.entity.js';

export interface SemesterView {
  id: string;
  academicYearId: string;
  name: string;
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

  async listAcademicYears(): Promise<AcademicYearView[]> {
    const [years, semesters] = await Promise.all([
      this.yearRepo.find({ order: { startsOn: 'DESC' } }),
      this.semesterRepo.find({ order: { name: 'ASC' } }),
    ]);

    const semMap = new Map<string, SemesterView[]>();
    for (const sem of semesters) {
      const list = semMap.get(sem.academicYearId) ?? [];
      list.push({
        id: sem.id,
        academicYearId: sem.academicYearId,
        name: sem.name,
        isActive: sem.isActive,
      });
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

  async createAcademicYear(
    dto: CreateAcademicYearDto,
    actorUserId: string,
  ): Promise<AcademicYearView> {
    const name = dto.name.trim();
    if (!name) {
      throw new BadRequestException('Nama tahun ajaran wajib diisi');
    }
    if (dto.startsOn >= dto.endsOn) {
      throw new BadRequestException('Tanggal mulai harus lebih awal dari tanggal selesai');
    }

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
          startsOn: dto.startsOn,
          endsOn: dto.endsOn,
          isActive: activate,
        }),
      );

      const ganjil = await txSemRepo.save(
        txSemRepo.create({
          academicYearId: year.id,
          name: 'Ganjil',
          isActive: activate,
        }),
      );
      const genap = await txSemRepo.save(
        txSemRepo.create({
          academicYearId: year.id,
          name: 'Genap',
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

    return {
      id: created.year.id,
      name: created.year.name,
      startsOn: created.year.startsOn,
      endsOn: created.year.endsOn,
      isActive: created.year.isActive,
      semesters: created.semesters.map((s) => ({
        id: s.id,
        academicYearId: s.academicYearId,
        name: s.name,
        isActive: s.isActive,
      })),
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
