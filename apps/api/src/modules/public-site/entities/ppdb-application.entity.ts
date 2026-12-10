import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

export type PpdbGender = 'L' | 'P';
export type PpdbStatus = 'submitted' | 'verified' | 'accepted' | 'rejected';

@Entity({ schema: 'public_site', name: 'ppdb_applications' })
export class PpdbApplication {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'registration_code', type: 'text', unique: true })
  registrationCode!: string;

  @Column({ name: 'academic_year_label', type: 'text' })
  academicYearLabel!: string;

  @Column({ name: 'student_full_name', type: 'text' })
  studentFullName!: string;

  @Column({ name: 'birth_date', type: 'date' })
  birthDate!: string;

  @Column({ type: 'text' })
  gender!: PpdbGender;

  @Column({ name: 'previous_school', type: 'text', nullable: true })
  previousSchool!: string | null;

  @Column({ name: 'guardian_name', type: 'text' })
  guardianName!: string;

  @Column({ name: 'guardian_phone', type: 'text' })
  guardianPhone!: string;

  @Column({ type: 'text', nullable: true })
  address!: string | null;

  @Column({ type: 'text', default: 'submitted' })
  status!: PpdbStatus;

  @Column({ name: 'review_note', type: 'text', nullable: true })
  reviewNote!: string | null;

  @Column({ name: 'reviewed_by', type: 'uuid', nullable: true })
  reviewedBy!: string | null;

  @Column({ name: 'reviewed_at', type: 'timestamptz', nullable: true })
  reviewedAt!: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
