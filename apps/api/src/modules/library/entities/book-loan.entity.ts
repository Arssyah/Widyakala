import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity.js';
import { LibraryBook } from './library-book.entity.js';

export type BookLoanStatus = 'borrowed' | 'returned';

@Entity({ schema: 'library', name: 'book_loans' })
export class BookLoan {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'book_id', type: 'uuid' })
  bookId!: string;

  @Column({ name: 'borrower_user_id', type: 'uuid' })
  borrowerUserId!: string;

  @Column({ name: 'borrowed_on', type: 'date' })
  borrowedOn!: string;

  @Column({ name: 'due_on', type: 'date' })
  dueOn!: string;

  @Column({ name: 'returned_on', type: 'date', nullable: true })
  returnedOn!: string | null;

  @Column({ name: 'status', type: 'text', default: 'borrowed' })
  status!: BookLoanStatus;

  @Column({ name: 'notes', type: 'text', nullable: true })
  notes!: string | null;

  @Column({ name: 'recorded_by', type: 'uuid', nullable: true })
  recordedBy!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @ManyToOne(() => LibraryBook, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'book_id' })
  book!: LibraryBook;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'borrower_user_id' })
  borrower!: User;
}
