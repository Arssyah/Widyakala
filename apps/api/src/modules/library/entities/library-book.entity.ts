import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

export type BookAcquisitionType = 'lama' | 'baru';

@Entity({ schema: 'library', name: 'books' })
export class LibraryBook {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'code', type: 'text', unique: true })
  code!: string;

  @Column({ name: 'isbn', type: 'text', nullable: true })
  isbn!: string | null;

  @Column({ name: 'title', type: 'text' })
  title!: string;

  @Column({ name: 'author', type: 'text', nullable: true })
  author!: string | null;

  @Column({ name: 'publisher', type: 'text', nullable: true })
  publisher!: string | null;

  @Column({ name: 'publish_year', type: 'int', nullable: true })
  publishYear!: number | null;

  @Column({ name: 'category', type: 'text', default: 'Umum' })
  category!: string;

  @Column({ name: 'acquisition_type', type: 'text', default: 'baru' })
  acquisitionType!: BookAcquisitionType;

  @Column({ name: 'total_copies', type: 'int', default: 1 })
  totalCopies!: number;

  @Column({ name: 'available_copies', type: 'int', default: 1 })
  availableCopies!: number;

  @Column({ name: 'shelf_location', type: 'text', nullable: true })
  shelfLocation!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
