import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ClassSubject } from '../../academic/entities/class-subject.entity.js';
import { Semester } from '../../academic/entities/semester.entity.js';
import { Student } from '../../academic/entities/student.entity.js';
import type { ReportPeriod } from './grading-period.entity.js';

@Entity({ schema: 'report_card', name: 'grade_entries' })
export class GradeEntry {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'semester_id', type: 'uuid' })
  semesterId!: string;

  @Column({ name: 'class_subject_id', type: 'uuid' })
  classSubjectId!: string;

  @Column({ name: 'student_id', type: 'uuid' })
  studentId!: string;

  @Column({ name: 'period', type: 'text' })
  period!: ReportPeriod;

  @Column({ name: 'score', type: 'numeric', precision: 5, scale: 2, nullable: true })
  score!: string | null;

  @Column({ name: 'descriptive_note', type: 'text', nullable: true })
  descriptiveNote!: string | null;

  @Column({ name: 'entered_by', type: 'uuid', nullable: true })
  enteredBy!: string | null;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @ManyToOne(() => Semester, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'semester_id' })
  semester!: Semester;

  @ManyToOne(() => ClassSubject, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'class_subject_id' })
  classSubject!: ClassSubject;

  @ManyToOne(() => Student, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'student_id' })
  student!: Student;
}
