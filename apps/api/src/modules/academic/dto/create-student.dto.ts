import {
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import type { StudentGender } from '../entities/student.entity.js';

export class CreateStudentDto {
  @IsString()
  @IsNotEmpty({ message: 'NIS wajib diisi' })
  @MaxLength(64)
  loginId!: string;

  @IsString()
  @IsNotEmpty({ message: 'Nama lengkap murid wajib diisi' })
  @MaxLength(150)
  fullName!: string;

  @IsOptional()
  @IsDateString({}, { message: 'Tanggal lahir tidak valid' })
  birthDate?: string;

  @IsOptional()
  @IsIn(['L', 'P'], { message: 'Jenis kelamin harus L atau P' })
  gender?: StudentGender;

  @IsOptional()
  @IsUUID('4')
  classId?: string;
}
