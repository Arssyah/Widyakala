import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { AcademicYear } from './academic-year.entity.js';

/**
 * Semester record (`Ganjil` / `Genap`) in `academic.semesters`.
 * A partial unique index enforces at most one active semester at a time.
 */
@Entity({ schema: 'academic', name: 'semesters' })
export class Semester {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'academic_year_id', type: 'uuid' })
  academicYearId!: string;

  @ManyToOne(() => AcademicYear, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'academic_year_id' })
  academicYear!: AcademicYear;

  @Column({ name: 'name', type: 'text' })
  name!: string;

  @Column({ name: 'starts_on', type: 'date', nullable: true })
  startsOn!: string | null;

  @Column({ name: 'ends_on', type: 'date', nullable: true })
  endsOn!: string | null;

  @Column({ name: 'is_active', type: 'boolean', default: false })
  isActive!: boolean;
}
