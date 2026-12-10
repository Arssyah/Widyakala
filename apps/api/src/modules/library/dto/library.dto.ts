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
import type { BookAcquisitionType } from '../entities/library-book.entity.js';

export class CreateBookDto {
  @IsString()
  @IsNotEmpty({ message: 'Kode buku wajib diisi' })
  @MaxLength(32)
  code!: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  isbn?: string;

  @IsString()
  @IsNotEmpty({ message: 'Judul buku wajib diisi' })
  @MaxLength(200)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  author?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  publisher?: string;

  @IsOptional()
  @IsInt()
  @Min(1900)
  @Max(2100)
  publishYear?: number;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  category?: string;

  @IsOptional()
  @IsIn(['lama', 'baru'])
  acquisitionType?: BookAcquisitionType;

  @IsInt()
  @Min(1)
  totalCopies!: number;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  shelfLocation?: string;
}

export class CreateLoanDto {
  @IsUUID('4')
  bookId!: string;

  @IsUUID('4')
  borrowerUserId!: string;

  @IsOptional()
  @IsDateString({}, { message: 'Tanggal pinjam tidak valid' })
  borrowedOn?: string;

  @IsDateString({}, { message: 'Tanggal jatuh tempo tidak valid' })
  dueOn!: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  notes?: string;
}

export class CreateReadingLogDto {
  @IsUUID('4')
  studentId!: string;

  @IsOptional()
  @ValidateIf((_, v) => v !== null && v !== '')
  @IsUUID('4')
  bookId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  bookTitle?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Tanggal baca tidak valid' })
  readOn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  summary?: string;
}
