import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/**
 * Academic year record in `academic.academic_years`.
 * A partial unique index enforces at most one active academic year at a time.
 */
@Entity({ schema: 'academic', name: 'academic_years' })
export class AcademicYear {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'name', type: 'text', unique: true })
  name!: string;

  @Column({ name: 'starts_on', type: 'date' })
  startsOn!: string;

  @Column({ name: 'ends_on', type: 'date' })
  endsOn!: string;

  @Column({ name: 'is_active', type: 'boolean', default: false })
  isActive!: boolean;
}
