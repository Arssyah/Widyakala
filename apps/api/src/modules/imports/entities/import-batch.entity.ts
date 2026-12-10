import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity.js';

export type ImportEntityType = 'students' | 'teachers' | 'guardians';

export interface ImportRowError {
  rowNumber: number;
  message: string;
}

@Entity({ schema: 'imports', name: 'import_batches' })
export class ImportBatch {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'entity_type', type: 'text' })
  entityType!: ImportEntityType;

  @Column({ name: 'file_name', type: 'text' })
  fileName!: string;

  @Column({ name: 'total_rows', type: 'int', default: 0 })
  totalRows!: number;

  @Column({ name: 'created_rows', type: 'int', default: 0 })
  createdRows!: number;

  @Column({ name: 'skipped_rows', type: 'int', default: 0 })
  skippedRows!: number;

  @Column({ name: 'failed_rows', type: 'int', default: 0 })
  failedRows!: number;

  @Column({ name: 'error_report', type: 'jsonb', default: () => "'[]'::jsonb" })
  errorReport!: ImportRowError[];

  @Column({ name: 'imported_by', type: 'uuid', nullable: true })
  importedBy!: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'imported_by' })
  importer!: User | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
