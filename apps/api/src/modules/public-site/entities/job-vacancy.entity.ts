import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

export type JobRoleType = 'guru' | 'staff' | 'lainnya';

@Entity({ schema: 'public_site', name: 'job_vacancies' })
export class JobVacancy {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'text' })
  title!: string;

  @Column({ name: 'role_type', type: 'text', default: 'guru' })
  roleType!: JobRoleType;

  @Column({ name: 'employment_type', type: 'text', default: 'tetap' })
  employmentType!: string;

  @Column({ type: 'text' })
  description!: string;

  @Column({ type: 'text', nullable: true })
  requirements!: string | null;

  @Column({ type: 'date', nullable: true })
  deadline!: string | null;

  @Column({ name: 'contact_info', type: 'text', nullable: true })
  contactInfo!: string | null;

  @Column({ name: 'is_open', type: 'boolean', default: true })
  isOpen!: boolean;

  @Column({ name: 'created_by', type: 'uuid', nullable: true })
  createdBy!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
