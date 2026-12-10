import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Semester } from '../../academic/entities/semester.entity.js';

export type ReportPeriod = 'mid' | 'final';

@Entity({ schema: 'report_card', name: 'grading_periods' })
export class GradingPeriod {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'semester_id', type: 'uuid' })
  semesterId!: string;

  @Column({ name: 'period', type: 'text' })
  period!: ReportPeriod;

  @Column({ name: 'is_locked', type: 'boolean', default: false })
  isLocked!: boolean;

  @Column({ name: 'updated_by', type: 'uuid', nullable: true })
  updatedBy!: string | null;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @ManyToOne(() => Semester, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'semester_id' })
  semester!: Semester;
}
