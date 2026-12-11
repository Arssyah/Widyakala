import { IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateTeacherDto {
  @IsString()
  @IsNotEmpty({ message: 'NIP / ID guru wajib diisi' })
  @MaxLength(64)
  loginId!: string;

  @IsString()
  @IsNotEmpty({ message: 'Nama lengkap guru wajib diisi' })
  @MaxLength(120)
  fullName!: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
