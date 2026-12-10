import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Letter } from './letter.entity.js';

@Entity({ schema: 'correspondence', name: 'archives' })
export class DocumentArchive {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'letter_id', type: 'uuid', nullable: true })
  letterId!: string | null;

  @ManyToOne(() => Letter, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'letter_id' })
  letter?: Letter | null;

  @Column({ name: 'archive_code', type: 'text', unique: true })
  archiveCode!: string;

  @Column({ type: 'text' })
  title!: string;

  @Column({ type: 'text', default: 'Surat Resmi' })
  category!: string;

  @Column({ name: 'document_date', type: 'date' })
  documentDate!: string;

  @Column({ name: 'retention_years', type: 'integer', default: 10 })
  retentionYears!: number;

  @Column({ name: 'retention_until', type: 'date' })
  retentionUntil!: string;

  @Column({ name: 'original_filename', type: 'text' })
  originalFilename!: string;

  @Column({ name: 'mime_type', type: 'text' })
  mimeType!: string;

  @Column({ name: 'file_size', type: 'integer' })
  fileSize!: number;

  @Column({ name: 'storage_path', type: 'text' })
  storagePath!: string;

  @Column({ name: 'sha256_checksum', type: 'text' })
  sha256Checksum!: string;

  @Column({ type: 'text', nullable: true })
  notes!: string | null;

  @Column({ name: 'uploaded_by', type: 'uuid', nullable: true })
  uploadedBy!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
