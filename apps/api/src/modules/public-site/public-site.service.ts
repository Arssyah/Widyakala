import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { type Repository } from 'typeorm';
import type { TenantConfig } from '../../config/tenant.config.js';
import { AuditService } from '../audit/audit.service.js';
import type {
  CreateJobVacancyDto,
  ReviewPpdbDto,
  SubmitPpdbDto,
  UpdateSchoolProfileDto,
} from './dto/public-site.dto.js';
import { JobVacancy } from './entities/job-vacancy.entity.js';
import { PpdbApplication } from './entities/ppdb-application.entity.js';
import { SchoolProfile } from './entities/school-profile.entity.js';

export interface PublicPpdbStatusView {
  registrationCode: string;
  academicYearLabel: string;
  studentFullName: string;
  status: PpdbApplication['status'];
  reviewNote: string | null;
  createdAt: string;
}

@Injectable()
export class PublicSiteService {
  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(SchoolProfile)
    private readonly profileRepo: Repository<SchoolProfile>,
    @InjectRepository(PpdbApplication)
    private readonly ppdbRepo: Repository<PpdbApplication>,
    @InjectRepository(JobVacancy)
    private readonly jobRepo: Repository<JobVacancy>,
    private readonly auditService: AuditService,
  ) {}

  async getOrCreateProfile(): Promise<SchoolProfile> {
    const existing = await this.profileRepo.findOneBy({ id: 1 });
    if (existing) return existing;

    const year = new Date().getFullYear();
    return this.profileRepo.save(
      this.profileRepo.create({
        id: 1,
        tagline: 'Sekolah Ramah Anak, Berkarakter, dan Berprestasi',
        about: null,
        vision: null,
        mission: null,
        address: null,
        phone: null,
        email: null,
        ppdbOpen: true,
        ppdbAcademicYear: `${year}/${year + 1}`,
        ppdbInfo: 'Pendaftaran murid baru dibuka secara daring melalui formulir di bawah ini.',
      }),
    );
  }

  async getPublicBundle(): Promise<{
    tenant: {
      name: string;
      levelCode: string;
      primaryColor: string;
      logoUrl: string | null;
    };
    profile: SchoolProfile;
    openJobs: JobVacancy[];
  }> {
    const tenant = this.configService.get<TenantConfig>('tenant');
    const profile = await this.getOrCreateProfile();
    const openJobs = await this.jobRepo.find({
      where: { isOpen: true },
      order: { createdAt: 'DESC' },
    });

    return {
      tenant: {
        name: tenant?.name ?? 'Sekolah',
        levelCode: tenant?.levelCode ?? 'SD',
        primaryColor: tenant?.primaryColor ?? '#1d4ed8',
        logoUrl: tenant?.logoFilePath ? '/api/v1/tenant/logo' : null,
      },
      profile,
      openJobs,
    };
  }

  async updateProfile(
    dto: UpdateSchoolProfileDto,
    actorUserId: string,
  ): Promise<SchoolProfile> {
    const profile = await this.getOrCreateProfile();
    if (dto.tagline !== undefined) profile.tagline = dto.tagline.trim() || null;
    if (dto.about !== undefined) profile.about = dto.about.trim() || null;
    if (dto.vision !== undefined) profile.vision = dto.vision.trim() || null;
    if (dto.mission !== undefined) profile.mission = dto.mission.trim() || null;
    if (dto.address !== undefined) profile.address = dto.address.trim() || null;
    if (dto.phone !== undefined) profile.phone = dto.phone.trim() || null;
    if (dto.email !== undefined) profile.email = dto.email.trim() || null;
    if (dto.ppdbOpen !== undefined) profile.ppdbOpen = dto.ppdbOpen;
    if (dto.ppdbAcademicYear !== undefined) {
      profile.ppdbAcademicYear = dto.ppdbAcademicYear.trim() || null;
    }
    if (dto.ppdbInfo !== undefined) profile.ppdbInfo = dto.ppdbInfo.trim() || null;

    const saved = await this.profileRepo.save(profile);
    await this.auditService.record({
      actorUserId,
      action: 'public_site.profile_updated',
      entity: 'school_profile',
      entityId: '1',
      meta: { ppdbOpen: saved.ppdbOpen, ppdbAcademicYear: saved.ppdbAcademicYear },
    });
    return saved;
  }

  // ---- PPDB ----

  async submitPpdb(dto: SubmitPpdbDto): Promise<PublicPpdbStatusView> {
    const profile = await this.getOrCreateProfile();
    if (!profile.ppdbOpen) {
      throw new BadRequestException('Pendaftaran PPDB saat ini sedang ditutup');
    }

    const year = new Date().getFullYear();
    const count = await this.ppdbRepo.count();
    const registrationCode = `PPDB-${year}-${String(count + 1).padStart(4, '0')}`;
    const academicYearLabel =
      profile.ppdbAcademicYear?.trim() || `${year}/${year + 1}`;

    const saved = await this.ppdbRepo.save(
      this.ppdbRepo.create({
        registrationCode,
        academicYearLabel,
        studentFullName: dto.studentFullName.trim(),
        birthDate: dto.birthDate,
        gender: dto.gender,
        previousSchool: dto.previousSchool?.trim() || null,
        guardianName: dto.guardianName.trim(),
        guardianPhone: dto.guardianPhone.trim(),
        address: dto.address?.trim() || null,
        status: 'submitted',
        reviewNote: null,
        reviewedBy: null,
        reviewedAt: null,
      }),
    );

    return {
      registrationCode: saved.registrationCode,
      academicYearLabel: saved.academicYearLabel,
      studentFullName: saved.studentFullName,
      status: saved.status,
      reviewNote: saved.reviewNote,
      createdAt: saved.createdAt.toISOString(),
    };
  }

  async lookupPpdbStatus(code: string): Promise<PublicPpdbStatusView> {
    const normalized = code.trim().toUpperCase();
    const app = await this.ppdbRepo.findOneBy({ registrationCode: normalized });
    if (!app) {
      throw new NotFoundException(
        `Kode pendaftaran "${normalized}" tidak ditemukan`,
      );
    }
    return {
      registrationCode: app.registrationCode,
      academicYearLabel: app.academicYearLabel,
      studentFullName: app.studentFullName,
      status: app.status,
      reviewNote: app.reviewNote,
      createdAt: app.createdAt.toISOString(),
    };
  }

  async listPpdbApplications(): Promise<PpdbApplication[]> {
    return this.ppdbRepo.find({ order: { createdAt: 'DESC' } });
  }

  async reviewPpdb(
    id: string,
    dto: ReviewPpdbDto,
    actorUserId: string,
  ): Promise<PpdbApplication> {
    const app = await this.ppdbRepo.findOneBy({ id });
    if (!app) {
      throw new NotFoundException('Data pendaftar PPDB tidak ditemukan');
    }
    app.status = dto.status;
    app.reviewNote = dto.reviewNote?.trim() || null;
    app.reviewedBy = actorUserId;
    app.reviewedAt = new Date();
    const saved = await this.ppdbRepo.save(app);

    await this.auditService.record({
      actorUserId,
      action: `public_site.ppdb_${dto.status}`,
      entity: 'ppdb_applications',
      entityId: saved.id,
      meta: {
        registrationCode: saved.registrationCode,
        status: saved.status,
      },
    });
    return saved;
  }

  // ---- Job Vacancies ----

  async listAllJobs(): Promise<JobVacancy[]> {
    return this.jobRepo.find({ order: { createdAt: 'DESC' } });
  }

  async createJob(
    dto: CreateJobVacancyDto,
    actorUserId: string,
  ): Promise<JobVacancy> {
    const saved = await this.jobRepo.save(
      this.jobRepo.create({
        title: dto.title.trim(),
        roleType: dto.roleType ?? 'guru',
        employmentType: dto.employmentType?.trim() || 'tetap',
        description: dto.description.trim(),
        requirements: dto.requirements?.trim() || null,
        deadline: dto.deadline || null,
        contactInfo: dto.contactInfo?.trim() || null,
        isOpen: true,
        createdBy: actorUserId,
      }),
    );

    await this.auditService.record({
      actorUserId,
      action: 'public_site.job_created',
      entity: 'job_vacancies',
      entityId: saved.id,
      meta: { title: saved.title, roleType: saved.roleType },
    });
    return saved;
  }

  async toggleJob(id: string, actorUserId: string): Promise<JobVacancy> {
    const job = await this.jobRepo.findOneBy({ id });
    if (!job) {
      throw new NotFoundException('Lowongan kerja tidak ditemukan');
    }
    job.isOpen = !job.isOpen;
    const saved = await this.jobRepo.save(job);
    await this.auditService.record({
      actorUserId,
      action: 'public_site.job_toggled',
      entity: 'job_vacancies',
      entityId: saved.id,
      meta: { isOpen: saved.isOpen },
    });
    return saved;
  }

  async deleteJob(id: string, actorUserId: string): Promise<void> {
    const job = await this.jobRepo.findOneBy({ id });
    if (!job) {
      throw new NotFoundException('Lowongan kerja tidak ditemukan');
    }
    await this.jobRepo.remove(job);
    await this.auditService.record({
      actorUserId,
      action: 'public_site.job_deleted',
      entity: 'job_vacancies',
      entityId: id,
      meta: { title: job.title },
    });
  }
}
