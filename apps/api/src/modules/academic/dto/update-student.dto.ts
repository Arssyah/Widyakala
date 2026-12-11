import { IsBoolean, IsDateString, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateStudentDto {
  @IsString()
  @IsNotEmpty({ message: 'NIS wajib diisi' })
  @MaxLength(64)
  loginId!: string;

  @IsString()
  @IsNotEmpty({ message: 'Nama lengkap murid wajib diisi' })
  @MaxLength(120)
  fullName!: string;

  @IsOptional()
  @IsDateString({}, { message: 'Tanggal lahir tidak valid' })
  birthDate?: string | null;

  @IsOptional()
  @IsIn(['L', 'P'], { message: 'Jenis kelamin harus L atau P' })
  gender?: 'L' | 'P' | null;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
