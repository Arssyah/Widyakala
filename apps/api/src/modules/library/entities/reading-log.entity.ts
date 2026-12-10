import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Student } from '../../academic/entities/student.entity.js';
import { LibraryBook } from './library-book.entity.js';

@Entity({ schema: 'library', name: 'reading_logs' })
export class ReadingLog {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'student_id', type: 'uuid' })
  studentId!: string;

  @Column({ name: 'book_id', type: 'uuid', nullable: true })
  bookId!: string | null;

  @Column({ name: 'book_title', type: 'text' })
  bookTitle!: string;

  @Column({ name: 'read_on', type: 'date' })
  readOn!: string;

  @Column({ name: 'summary', type: 'text', nullable: true })
  summary!: string | null;

  @Column({ name: 'recorded_by', type: 'uuid', nullable: true })
  recordedBy!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @ManyToOne(() => Student, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'student_id' })
  student!: Student;

  @ManyToOne(() => LibraryBook, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'book_id' })
  book!: LibraryBook | null;
}
