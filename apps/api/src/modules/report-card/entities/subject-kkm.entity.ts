import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { AcademicYear } from '../../academic/entities/academic-year.entity.js';
import { Subject } from '../../academic/entities/subject.entity.js';

@Entity({ schema: 'report_card', name: 'subject_kkm' })
export class SubjectKkm {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'subject_id', type: 'uuid' })
  subjectId!: string;

  @Column({ name: 'grade_number', type: 'int' })
  gradeNumber!: number;

  @Column({ name: 'academic_year_id', type: 'uuid' })
  academicYearId!: string;

  @Column({ name: 'kkm', type: 'numeric', precision: 5, scale: 2 })
  kkm!: string;

  @Column({ name: 'set_by', type: 'uuid', nullable: true })
  setBy!: string | null;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @ManyToOne(() => Subject, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'subject_id' })
  subject!: Subject;

  @ManyToOne(() => AcademicYear, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'academic_year_id' })
  academicYear!: AcademicYear;
}
