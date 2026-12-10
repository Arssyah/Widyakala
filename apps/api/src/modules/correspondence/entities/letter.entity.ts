import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { LetterTemplate } from './letter-template.entity.js';

export type LetterDirection = 'outgoing' | 'incoming';
export type LetterStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'archived';

@Entity({ schema: 'correspondence', name: 'letters' })
export class Letter {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'letter_number', type: 'text', unique: true })
  letterNumber!: string;

  @Column({ name: 'template_id', type: 'uuid', nullable: true })
  templateId!: string | null;

  @ManyToOne(() => LetterTemplate, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'template_id' })
  template?: LetterTemplate | null;

  @Column({ type: 'text', default: 'outgoing' })
  direction!: LetterDirection;

  @Column({ type: 'text' })
  subject!: string;

  @Column({ type: 'text' })
  recipient!: string;

  @Column({ name: 'letter_date', type: 'date' })
  letterDate!: string;

  @Column({ name: 'rendered_body', type: 'text' })
  renderedBody!: string;

  @Column({ type: 'text', default: 'draft' })
  status!: LetterStatus;

  @Column({ name: 'approval_note', type: 'text', nullable: true })
  approvalNote!: string | null;

  @Column({ name: 'created_by', type: 'uuid', nullable: true })
  createdBy!: string | null;

  @Column({ name: 'approved_by', type: 'uuid', nullable: true })
  approvedBy!: string | null;

  @Column({ name: 'approved_at', type: 'timestamptz', nullable: true })
  approvedAt!: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
