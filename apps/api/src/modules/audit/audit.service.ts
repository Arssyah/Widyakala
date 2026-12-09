import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { AuditLog } from './entities/audit-log.entity.js';

export interface AuditRecordInput {
  actorUserId: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  meta?: Record<string, unknown> | null;
}

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private readonly auditRepo: Repository<AuditLog>,
  ) {}

  /**
   * Persist an audit event. Callers must never place passwords or raw tokens in `meta`.
   */
  async record(input: AuditRecordInput): Promise<void> {
    const entry = this.auditRepo.create({
      actorUserId: input.actorUserId,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId ?? null,
      meta: input.meta ?? null,
    });
    await this.auditRepo.save(entry);
  }
}
