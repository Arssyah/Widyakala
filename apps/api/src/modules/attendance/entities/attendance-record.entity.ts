import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { SchoolClass } from '../../academic/entities/school-class.entity.js';
import { Student } from '../../academic/entities/student.entity.js';
import { User } from '../../users/entities/user.entity.js';

export type AttendanceStatus = 'hadir' | 'sakit' | 'izin' | 'alpa';
export type ExcuseStatus = 'none' | 'submitted' | 'approved' | 'rejected';

@Entity({ schema: 'attendance', name: 'attendance_records' })
export class AttendanceRecord {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'class_id', type: 'uuid' })
  classId!: string;

  @Column({ name: 'student_id', type: 'uuid' })
  studentId!: string;

  @Column({ name: 'date', type: 'date' })
  date!: string;

  @Column({ name: 'status', type: 'text' })
  status!: AttendanceStatus;

  @Column({ name: 'excuse_due_on', type: 'date', nullable: true })
  excuseDueOn!: string | null;

  @Column({ name: 'excuse_status', type: 'text', nullable: true })
  excuseStatus!: ExcuseStatus | null;

  @Column({ name: 'excuse_submitted_at', type: 'timestamptz', nullable: true })
  excuseSubmittedAt!: Date | null;

  @Column({ name: 'excuse_verified_by', type: 'uuid', nullable: true })
  excuseVerifiedBy!: string | null;

  @Column({ name: 'excuse_verified_at', type: 'timestamptz', nullable: true })
  excuseVerifiedAt!: Date | null;

  @Column({ name: 'note', type: 'text', nullable: true })
  note!: string | null;

  @Column({ name: 'recorded_by', type: 'uuid', nullable: true })
  recordedBy!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @ManyToOne(() => SchoolClass, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'class_id' })
  schoolClass!: SchoolClass;

  @ManyToOne(() => Student, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'student_id' })
  student!: Student;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'excuse_verified_by' })
  verifier!: User | null;
}
