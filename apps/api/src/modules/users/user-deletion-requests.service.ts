import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, type Repository } from 'typeorm';
import { AuditService } from '../audit/audit.service.js';
import type {
  CreateDeletionRequestDto,
  DecideDeletionRequestDto,
} from './dto/deletion-request.dto.js';
import { UserDeletionRequest } from './entities/user-deletion-request.entity.js';
import { User } from './entities/user.entity.js';
import {
  collectUserDeletionSnapshot,
  type UserRelatedDataSummary,
} from './user-deletion.helper.js';
import { UsersService } from './users.service.js';

export interface DeletionRequestView {
  id: string;
  targetUserId: string | null;
  targetLoginId: string;
  targetFullName: string;
  targetUserType: string;
  reason: string;
  relatedDataSummary: UserRelatedDataSummary;
  status: UserDeletionRequest['status'];
  requesterName: string | null;
  deciderName: string | null;
  decisionNote: string | null;
  decidedAt: string | null;
  executedAt: string | null;
  createdAt: string;
}

@Injectable()
export class UserDeletionRequestsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(UserDeletionRequest)
    private readonly reqRepo: Repository<UserDeletionRequest>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly usersService: UsersService,
    private readonly auditService: AuditService,
  ) {}

  private toView(r: UserDeletionRequest): DeletionRequestView {
    return {
      id: r.id,
      targetUserId: r.targetUserId,
      targetLoginId: r.targetLoginId,
      targetFullName: r.targetFullName,
      targetUserType: r.targetUserType,
      reason: r.reason,
      relatedDataSummary: r.relatedDataSummary,
      status: r.status,
      requesterName: r.requester?.fullName ?? null,
      deciderName: r.decider?.fullName ?? null,
      decisionNote: r.decisionNote,
      decidedAt: r.decidedAt ? r.decidedAt.toISOString() : null,
      executedAt: r.executedAt ? r.executedAt.toISOString() : null,
      createdAt: r.createdAt.toISOString(),
    };
  }

  async listRequests(): Promise<DeletionRequestView[]> {
    const rows = await this.reqRepo.find({
      relations: { requester: true, decider: true },
      order: { createdAt: 'DESC' },
    });
    return rows.map((r) => this.toView(r));
  }

  async createRequest(
    dto: CreateDeletionRequestDto,
    actorUserId: string,
  ): Promise<DeletionRequestView> {
    if (dto.targetUserId === actorUserId) {
      throw new BadRequestException('Tidak dapat mengajukan penghapusan akun sendiri');
    }

    const target = await this.userRepo.findOneBy({ id: dto.targetUserId });
    if (!target) {
      throw new NotFoundException('Pengguna target tidak ditemukan');
    }

    const existingPending = await this.reqRepo.findOneBy({
      targetUserId: target.id,
      status: 'pending',
    });
    if (existingPending) {
      throw new ConflictException(
        'Permohonan penghapusan untuk akun ini masih menunggu persetujuan Kepala Sekolah',
      );
    }

    const { relatedDataSummary } = await collectUserDeletionSnapshot(
      this.dataSource.manager,
      target.id,
    );

    const saved = await this.reqRepo.save(
      this.reqRepo.create({
        targetUserId: target.id,
        targetLoginId: target.loginId,
        targetFullName: target.fullName,
        targetUserType: target.userType,
        reason: dto.reason.trim(),
        relatedDataSummary,
        status: 'pending',
        requestedBy: actorUserId,
        decidedBy: null,
        decisionNote: null,
        decidedAt: null,
        executedAt: null,
      }),
    );

    await this.auditService.record({
      actorUserId,
      action: 'users.deletion_requested',
      entity: 'user_deletion_requests',
      entityId: saved.id,
      meta: {
        targetUserId: target.id,
        targetLoginId: target.loginId,
        reason: saved.reason,
        relatedDataSummary,
      },
    });

    const loaded = await this.reqRepo.findOne({
      where: { id: saved.id },
      relations: { requester: true, decider: true },
    });
    return this.toView(loaded ?? saved);
  }

  async decideRequest(
    requestId: string,
    dto: DecideDeletionRequestDto,
    actorUserId: string,
  ): Promise<DeletionRequestView> {
    const req = await this.reqRepo.findOne({
      where: { id: requestId },
      relations: { requester: true, decider: true },
    });
    if (!req) {
      throw new NotFoundException('Permohonan penghapusan tidak ditemukan');
    }
    if (req.status !== 'pending') {
      throw new BadRequestException('Permohonan ini sudah diproses sebelumnya');
    }

    const now = new Date();
    req.status = dto.decision;
    req.decidedBy = actorUserId;
    req.decisionNote = dto.note?.trim() || null;
    req.decidedAt = now;

    if (dto.decision === 'approved') {
      if (req.targetUserId) {
        const stillExists = await this.userRepo.findOneBy({ id: req.targetUserId });
        if (stillExists) {
          await this.usersService.deleteUser(req.targetUserId, actorUserId);
        }
      }
      req.targetUserId = null;
      req.executedAt = now;
    }

    const saved = await this.reqRepo.save(req);

    await this.auditService.record({
      actorUserId,
      action: `users.deletion_${dto.decision}`,
      entity: 'user_deletion_requests',
      entityId: saved.id,
      meta: {
        targetLoginId: saved.targetLoginId,
        decisionNote: saved.decisionNote,
        executed: dto.decision === 'approved',
      },
    });

    const reloaded = await this.reqRepo.findOne({
      where: { id: saved.id },
      relations: { requester: true, decider: true },
    });
    return this.toView(reloaded ?? saved);
  }

  async cancelRequest(
    requestId: string,
    actorUserId: string,
  ): Promise<DeletionRequestView> {
    const req = await this.reqRepo.findOne({
      where: { id: requestId },
      relations: { requester: true, decider: true },
    });
    if (!req) {
      throw new NotFoundException('Permohonan penghapusan tidak ditemukan');
    }
    if (req.status !== 'pending') {
      throw new BadRequestException('Hanya permohonan menunggu yang dapat dibatalkan');
    }

    req.status = 'cancelled';
    req.decidedBy = actorUserId;
    req.decidedAt = new Date();
    const saved = await this.reqRepo.save(req);

    await this.auditService.record({
      actorUserId,
      action: 'users.deletion_cancelled',
      entity: 'user_deletion_requests',
      entityId: saved.id,
      meta: { targetLoginId: saved.targetLoginId },
    });

    return this.toView(saved);
  }
}
