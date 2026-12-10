import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Guardian } from './guardian.entity.js';
import { Student } from './student.entity.js';

@Entity({ schema: 'academic', name: 'student_guardians' })
export class StudentGuardian {
  @PrimaryColumn({ name: 'student_id', type: 'uuid' })
  studentId!: string;

  @PrimaryColumn({ name: 'guardian_id', type: 'uuid' })
  guardianId!: string;

  @Column({ name: 'relation', type: 'text', default: 'Wali' })
  relation!: string;

  @ManyToOne(() => Student, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'student_id' })
  student!: Student;

  @ManyToOne(() => Guardian, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'guardian_id' })
  guardian!: Guardian;
}
