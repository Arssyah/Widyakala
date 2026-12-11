import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { UserRelatedDataSummary } from '../user-deletion.helper.js';
import { User } from './user.entity.js';

export type DeletionRequestStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'cancelled';

@Entity({ schema: 'core', name: 'user_deletion_requests' })
export class UserDeletionRequest {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'target_user_id', type: 'uuid', nullable: true })
  targetUserId!: string | null;

  @Column({ name: 'target_login_id', type: 'text' })
  targetLoginId!: string;

  @Column({ name: 'target_full_name', type: 'text' })
  targetFullName!: string;

  @Column({ name: 'target_user_type', type: 'text' })
  targetUserType!: string;

  @Column({ type: 'text' })
  reason!: string;

  @Column({ name: 'related_data_summary', type: 'jsonb' })
  relatedDataSummary!: UserRelatedDataSummary;

  @Column({ type: 'text', default: 'pending' })
  status!: DeletionRequestStatus;

  @Column({ name: 'requested_by', type: 'uuid', nullable: true })
  requestedBy!: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'requested_by' })
  requester?: User | null;

  @Column({ name: 'decided_by', type: 'uuid', nullable: true })
  decidedBy!: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'decided_by' })
  decider?: User | null;

  @Column({ name: 'decision_note', type: 'text', nullable: true })
  decisionNote!: string | null;

  @Column({ name: 'decided_at', type: 'timestamptz', nullable: true })
  decidedAt!: Date | null;

  @Column({ name: 'executed_at', type: 'timestamptz', nullable: true })
  executedAt!: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
