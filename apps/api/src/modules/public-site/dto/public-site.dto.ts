import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import type { JobRoleType } from '../entities/job-vacancy.entity.js';
import type { PpdbGender, PpdbStatus } from '../entities/ppdb-application.entity.js';

export class UpdateSchoolProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  tagline?: string;

  @IsOptional()
  @IsString()
  @MaxLength(3000)
  about?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1500)
  vision?: string;

  @IsOptional()
  @IsString()
  @MaxLength(3000)
  mission?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  address?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  phone?: string;

  @IsOptional()
  @ValidateIf((_, v) => v !== null && v !== '')
  @IsEmail({}, { message: 'Format email sekolah tidak valid' })
  @MaxLength(120)
  email?: string;

  @IsOptional()
  @IsBoolean()
  ppdbOpen?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  ppdbAcademicYear?: string;

  @IsOptional()
  @IsString()
  @MaxLength(3000)
  ppdbInfo?: string;
}

export class SubmitPpdbDto {
  @IsString()
  @IsNotEmpty({ message: 'Nama lengkap calon murid wajib diisi' })
  @MaxLength(150)
  studentFullName!: string;

  @IsDateString({}, { message: 'Tanggal lahir tidak valid' })
  birthDate!: string;

  @IsIn(['L', 'P'], { message: 'Jenis kelamin harus L atau P' })
  gender!: PpdbGender;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  previousSchool?: string;

  @IsString()
  @IsNotEmpty({ message: 'Nama orang tua / wali wajib diisi' })
  @MaxLength(150)
  guardianName!: string;

  @IsString()
  @IsNotEmpty({ message: 'Nomor telepon / WhatsApp wali wajib diisi' })
  @MaxLength(32)
  guardianPhone!: string;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  address?: string;
}

export class ReviewPpdbDto {
  @IsIn(['verified', 'accepted', 'rejected'])
  status!: Exclude<PpdbStatus, 'submitted'>;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reviewNote?: string;
}

export class CreateJobVacancyDto {
  @IsString()
  @IsNotEmpty({ message: 'Judul lowongan wajib diisi' })
  @MaxLength(150)
  title!: string;

  @IsOptional()
  @IsIn(['guru', 'staff', 'lainnya'])
  roleType?: JobRoleType;

  @IsOptional()
  @IsString()
  @MaxLength(48)
  employmentType?: string;

  @IsString()
  @IsNotEmpty({ message: 'Deskripsi pekerjaan wajib diisi' })
  @MaxLength(3000)
  description!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  requirements?: string;

  @IsOptional()
  @ValidateIf((_, v) => v !== null && v !== '')
  @IsDateString({}, { message: 'Tanggal batas lamaran tidak valid' })
  deadline?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  contactInfo?: string;
}
