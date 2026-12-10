import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity({ schema: 'public_site', name: 'school_profile' })
export class SchoolProfile {
  @PrimaryColumn({ type: 'integer', default: 1 })
  id!: number;

  @Column({ type: 'text', nullable: true })
  tagline!: string | null;

  @Column({ type: 'text', nullable: true })
  about!: string | null;

  @Column({ type: 'text', nullable: true })
  vision!: string | null;

  @Column({ type: 'text', nullable: true })
  mission!: string | null;

  @Column({ type: 'text', nullable: true })
  address!: string | null;

  @Column({ type: 'text', nullable: true })
  phone!: string | null;

  @Column({ type: 'text', nullable: true })
  email!: string | null;

  @Column({ name: 'ppdb_open', type: 'boolean', default: true })
  ppdbOpen!: boolean;

  @Column({ name: 'ppdb_academic_year', type: 'text', nullable: true })
  ppdbAcademicYear!: string | null;

  @Column({ name: 'ppdb_info', type: 'text', nullable: true })
  ppdbInfo!: string | null;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
