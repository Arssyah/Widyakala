import {
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { Type } from 'class-transformer';
import type { LetterDirection } from '../entities/letter.entity.js';

export class CreateLetterTemplateDto {
  @IsString()
  @IsNotEmpty({ message: 'Kode template wajib diisi' })
  @MaxLength(32)
  code!: string;

  @IsString()
  @IsNotEmpty({ message: 'Nama template wajib diisi' })
  @MaxLength(150)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  category?: string;

  @IsOptional()
  @IsString()
  @MaxLength(24)
  numberPrefix?: string;

  @IsString()
  @IsNotEmpty({ message: 'Isi template wajib diisi' })
  @MaxLength(15000)
  bodyTemplate!: string;
}

export class CreateLetterDto {
  @IsOptional()
  @ValidateIf((_, v) => v !== null && v !== '')
  @IsUUID('4')
  templateId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  letterNumber?: string;

  @IsOptional()
  @IsIn(['outgoing', 'incoming'])
  direction?: LetterDirection;

  @IsString()
  @IsNotEmpty({ message: 'Perihal surat wajib diisi' })
  @MaxLength(200)
  subject!: string;

  @IsString()
  @IsNotEmpty({ message: 'Tujuan / pengirim surat wajib diisi' })
  @MaxLength(150)
  recipient!: string;

  @IsOptional()
  @IsDateString({}, { message: 'Tanggal surat tidak valid' })
  letterDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20000)
  body?: string;
}

export class DecideLetterDto {
  @IsIn(['approved', 'rejected'])
  decision!: 'approved' | 'rejected';

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class CreateArchiveDto {
  @IsOptional()
  @ValidateIf((_, v) => v !== null && v !== '')
  @IsUUID('4')
  letterId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  archiveCode?: string;

  @IsString()
  @IsNotEmpty({ message: 'Judul dokumen arsip wajib diisi' })
  @MaxLength(200)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  category?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Tanggal dokumen tidak valid' })
  documentDate?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  retentionYears?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}
