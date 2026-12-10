import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity.js';
import { AcademicYear } from './academic-year.entity.js';

/**
 * Classroom / homeroom group (rombongan belajar) in `academic.classes`.
 */
@Entity({ schema: 'academic', name: 'classes' })
export class SchoolClass {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'academic_year_id', type: 'uuid' })
  academicYearId!: string;

  @ManyToOne(() => AcademicYear, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'academic_year_id' })
  academicYear!: AcademicYear;

  @Column({ name: 'name', type: 'text' })
  name!: string;

  @Column({ name: 'level_code', type: 'text' })
  levelCode!: string;

  @Column({ name: 'grade_number', type: 'int' })
  gradeNumber!: number;

  @Column({ name: 'homeroom_teacher_id', type: 'uuid', nullable: true })
  homeroomTeacherId!: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'homeroom_teacher_id' })
  homeroomTeacher!: User | null;
}
