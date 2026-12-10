import fs from 'node:fs';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { type Repository } from 'typeorm';
import type { TenantConfig } from '../../config/tenant.config.js';
import { AuditService } from '../audit/audit.service.js';
import {
  computeRetentionUntil,
  removeArchiveFileQuietly,
  resolveSafeArchiveFilePath,
  saveArchiveFileToDisk,
  type UploadedArchiveFile,
} from './archive-storage.util.js';
import type {
  CreateArchiveDto,
  CreateLetterDto,
  CreateLetterTemplateDto,
  DecideLetterDto,
} from './dto/correspondence.dto.js';
import { DocumentArchive } from './entities/document-archive.entity.js';
import { LetterTemplate } from './entities/letter-template.entity.js';
import { Letter } from './entities/letter.entity.js';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

@Injectable()
export class CorrespondenceService {
  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(LetterTemplate)
    private readonly templateRepo: Repository<LetterTemplate>,
    @InjectRepository(Letter)
    private readonly letterRepo: Repository<Letter>,
    @InjectRepository(DocumentArchive)
    private readonly archiveRepo: Repository<DocumentArchive>,
    private readonly auditService: AuditService,
  ) {}

  private getSchoolName(): string {
    const tenant = this.configService.get<TenantConfig>('tenant');
    return tenant?.name ?? 'Sekolah';
  }

  // ---- Templates ----

  async listTemplates(): Promise<LetterTemplate[]> {
    return this.templateRepo.find({ order: { code: 'ASC' } });
  }

  async createTemplate(
    dto: CreateLetterTemplateDto,
    actorUserId: string,
  ): Promise<LetterTemplate> {
    const code = dto.code.trim().toUpperCase();
    const existing = await this.templateRepo.findOneBy({ code });
    if (existing) {
      throw new ConflictException(`Kode template "${code}" sudah terdaftar`);
    }

    const saved = await this.templateRepo.save(
      this.templateRepo.create({
        code,
        name: dto.name.trim(),
        category: dto.category?.trim() || 'Umum',
        numberPrefix: (dto.numberPrefix?.trim() || 'SRT').toUpperCase(),
        bodyTemplate: dto.bodyTemplate,
        isActive: true,
        createdBy: actorUserId,
      }),
    );

    await this.auditService.record({
      actorUserId,
      action: 'correspondence.template_created',
      entity: 'letter_templates',
      entityId: saved.id,
      meta: { code: saved.code, name: saved.name },
    });

    return saved;
  }

  async deleteTemplate(id: string, actorUserId: string): Promise<void> {
    const existing = await this.templateRepo.findOneBy({ id });
    if (!existing) {
      throw new NotFoundException('Template surat tidak ditemukan');
    }
    await this.templateRepo.remove(existing);
    await this.auditService.record({
      actorUserId,
      action: 'correspondence.template_deleted',
      entity: 'letter_templates',
      entityId: id,
      meta: { code: existing.code },
    });
  }

  // ---- Letters ----

  async listLetters(): Promise<Letter[]> {
    return this.letterRepo.find({
      relations: { template: true },
      order: { letterDate: 'DESC', createdAt: 'DESC' },
    });
  }

  async createLetter(
    dto: CreateLetterDto,
    actorUserId: string,
  ): Promise<Letter> {
    let template: LetterTemplate | null = null;
    if (dto.templateId) {
      template = await this.templateRepo.findOneBy({ id: dto.templateId });
      if (!template) {
        throw new NotFoundException('Template surat tidak ditemukan');
      }
    }

    const letterDate = dto.letterDate || todayIso();
    const year = letterDate.slice(0, 4);
    const prefix = template?.numberPrefix || 'SRT';

    let letterNumber = dto.letterNumber?.trim();
    if (!letterNumber) {
      const count = await this.letterRepo.count();
      const seq = String(count + 1).padStart(3, '0');
      letterNumber = `${seq}/${prefix}/${year}`;
    }

    const duplicate = await this.letterRepo.findOneBy({ letterNumber });
    if (duplicate) {
      throw new ConflictException(`Nomor surat "${letterNumber}" sudah dipakai`);
    }

    const subject = dto.subject.trim();
    const recipient = dto.recipient.trim();
    const rawBody = dto.body?.trim() || template?.bodyTemplate || '';
    if (!rawBody) {
      throw new BadRequestException('Isi surat wajib diisi atau pilih template');
    }

    const renderedBody = rawBody
      .replace(/\{\{nama_sekolah\}\}/g, this.getSchoolName())
      .replace(/\{\{nomor_surat\}\}/g, letterNumber)
      .replace(/\{\{tanggal_surat\}\}/g, letterDate)
      .replace(/\{\{penerima\}\}/g, recipient)
      .replace(/\{\{perihal\}\}/g, subject);

    const saved = await this.letterRepo.save(
      this.letterRepo.create({
        letterNumber,
        templateId: template?.id ?? null,
        direction: dto.direction ?? 'outgoing',
        subject,
        recipient,
        letterDate,
        renderedBody,
        status: 'draft',
        approvalNote: null,
        createdBy: actorUserId,
        approvedBy: null,
        approvedAt: null,
      }),
    );

    await this.auditService.record({
      actorUserId,
      action: 'correspondence.letter_created',
      entity: 'letters',
      entityId: saved.id,
      meta: { letterNumber: saved.letterNumber, subject: saved.subject },
    });

    return saved;
  }

  async submitForApproval(id: string, actorUserId: string): Promise<Letter> {
    const letter = await this.letterRepo.findOneBy({ id });
    if (!letter) {
      throw new NotFoundException('Surat tidak ditemukan');
    }
    if (letter.status !== 'draft' && letter.status !== 'rejected') {
      throw new BadRequestException(
        'Hanya surat berstatus draf atau ditolak yang dapat diajukan persetujuan',
      );
    }

    letter.status = 'pending_approval';
    letter.approvalNote = null;
    const saved = await this.letterRepo.save(letter);

    await this.auditService.record({
      actorUserId,
      action: 'correspondence.letter_submitted',
      entity: 'letters',
      entityId: saved.id,
      meta: { letterNumber: saved.letterNumber },
    });

    return saved;
  }

  async decideLetter(
    id: string,
    dto: DecideLetterDto,
    actorUserId: string,
  ): Promise<Letter> {
    const letter = await this.letterRepo.findOneBy({ id });
    if (!letter) {
      throw new NotFoundException('Surat tidak ditemukan');
    }
    if (letter.status !== 'pending_approval') {
      throw new BadRequestException(
        'Surat belum dalam status menunggu persetujuan',
      );
    }

    letter.status = dto.decision;
    letter.approvalNote = dto.note?.trim() || null;
    letter.approvedBy = actorUserId;
    letter.approvedAt = new Date();
    const saved = await this.letterRepo.save(letter);

    await this.auditService.record({
      actorUserId,
      action: `correspondence.letter_${dto.decision}`,
      entity: 'letters',
      entityId: saved.id,
      meta: {
        letterNumber: saved.letterNumber,
        note: saved.approvalNote,
      },
    });

    return saved;
  }

  // ---- Archives (10-year retention) ----

  async listArchives(): Promise<DocumentArchive[]> {
    return this.archiveRepo.find({
      relations: { letter: true },
      order: { documentDate: 'DESC', createdAt: 'DESC' },
    });
  }

  async uploadArchive(
    dto: CreateArchiveDto,
    file: UploadedArchiveFile | undefined,
    actorUserId: string,
  ): Promise<DocumentArchive> {
    let linkedLetter: Letter | null = null;
    if (dto.letterId) {
      linkedLetter = await this.letterRepo.findOneBy({ id: dto.letterId });
      if (!linkedLetter) {
        throw new NotFoundException('Surat yang ditautkan tidak ditemukan');
      }
    }

    const documentDate = dto.documentDate || todayIso();
    const retentionYears = dto.retentionYears ?? 10;
    const retentionUntil = computeRetentionUntil(documentDate, retentionYears);

    let archiveCode = dto.archiveCode?.trim().toUpperCase();
    if (!archiveCode) {
      const count = await this.archiveRepo.count();
      archiveCode = `ARS-${documentDate.slice(0, 4)}-${String(count + 1).padStart(4, '0')}`;
    }

    const dup = await this.archiveRepo.findOneBy({ archiveCode });
    if (dup) {
      throw new ConflictException(`Kode arsip "${archiveCode}" sudah terdaftar`);
    }

    const stored = await saveArchiveFileToDisk(file);

    const saved = await this.archiveRepo.save(
      this.archiveRepo.create({
        letterId: linkedLetter?.id ?? null,
        archiveCode,
        title: dto.title.trim(),
        category: dto.category?.trim() || 'Surat Resmi',
        documentDate,
        retentionYears,
        retentionUntil,
        originalFilename: stored.originalFilename,
        mimeType: stored.mimeType,
        fileSize: stored.fileSize,
        storagePath: stored.storagePath,
        sha256Checksum: stored.sha256Checksum,
        notes: dto.notes?.trim() || null,
        uploadedBy: actorUserId,
      }),
    );

    if (linkedLetter && linkedLetter.status === 'approved') {
      linkedLetter.status = 'archived';
      await this.letterRepo.save(linkedLetter);
    }

    await this.auditService.record({
      actorUserId,
      action: 'correspondence.archive_uploaded',
      entity: 'archives',
      entityId: saved.id,
      meta: {
        archiveCode: saved.archiveCode,
        retentionUntil: saved.retentionUntil,
        sha256Checksum: saved.sha256Checksum,
      },
    });

    return saved;
  }

  async resolveArchiveDownload(id: string): Promise<{
    stream: fs.ReadStream;
    mimeType: string;
    originalFilename: string;
  }> {
    const archive = await this.archiveRepo.findOneBy({ id });
    if (!archive) {
      throw new NotFoundException('Dokumen arsip tidak ditemukan');
    }
    const fullPath = resolveSafeArchiveFilePath(archive.storagePath);
    if (!fs.existsSync(fullPath)) {
      throw new NotFoundException('File fisik arsip tidak ditemukan di penyimpanan');
    }
    return {
      stream: fs.createReadStream(fullPath),
      mimeType: archive.mimeType,
      originalFilename: archive.originalFilename,
    };
  }

  async deleteArchive(id: string, actorUserId: string): Promise<void> {
    const archive = await this.archiveRepo.findOneBy({ id });
    if (!archive) {
      throw new NotFoundException('Dokumen arsip tidak ditemukan');
    }
    await this.archiveRepo.remove(archive);
    await removeArchiveFileQuietly(archive.storagePath);

    await this.auditService.record({
      actorUserId,
      action: 'correspondence.archive_deleted',
      entity: 'archives',
      entityId: id,
      meta: {
        archiveCode: archive.archiveCode,
        retentionUntil: archive.retentionUntil,
      },
    });
  }
}
