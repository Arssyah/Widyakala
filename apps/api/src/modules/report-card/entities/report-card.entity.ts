import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { SchoolClass } from '../../academic/entities/school-class.entity.js';
import { Semester } from '../../academic/entities/semester.entity.js';
import { Student } from '../../academic/entities/student.entity.js';
import type { ReportPeriod } from './grading-period.entity.js';

export type ReportCardStatus = 'draft' | 'final';

export interface ReportCardSnapshotSubject {
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  kkm: number | null;
  score: number | null;
  passed: boolean | null;
  descriptiveNote: string | null;
}

export interface ReportCardSnapshot {
  academicYearName: string;
  semesterName: string;
  period: ReportPeriod;
  className: string;
  gradeNumber: number;
  studentNis: string;
  studentName: string;
  homeroomTeacherName: string | null;
  homeroomNote: string | null;
  subjects: ReportCardSnapshotSubject[];
  totalScore: number;
  averageScore: number;
  attendance: {
    hadir: number;
    sakit: number;
    izin: number;
    alpa: number;
  };
  showRanking: boolean;
  classRank: number | null;
  classTotal: number;
  gradeRank: number | null;
  gradeTotal: number;
  finalizedAt: string;
}

@Entity({ schema: 'report_card', name: 'report_cards' })
export class ReportCard {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'semester_id', type: 'uuid' })
  semesterId!: string;

  @Column({ name: 'student_id', type: 'uuid' })
  studentId!: string;

  @Column({ name: 'class_id', type: 'uuid' })
  classId!: string;

  @Column({ name: 'period', type: 'text' })
  period!: ReportPeriod;

  @Column({ name: 'homeroom_note', type: 'text', nullable: true })
  homeroomNote!: string | null;

  @Column({ name: 'status', type: 'text', default: 'draft' })
  status!: ReportCardStatus;

  @Column({ name: 'finalized_at', type: 'timestamptz', nullable: true })
  finalizedAt!: Date | null;

  @Column({ name: 'finalized_by', type: 'uuid', nullable: true })
  finalizedBy!: string | null;

  @Column({ name: 'snapshot', type: 'jsonb', nullable: true })
  snapshot!: ReportCardSnapshot | null;

  @ManyToOne(() => Semester, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'semester_id' })
  semester!: Semester;

  @ManyToOne(() => Student, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'student_id' })
  student!: Student;

  @ManyToOne(() => SchoolClass, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'class_id' })
  schoolClass!: SchoolClass;
}
