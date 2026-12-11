import { IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateGuardianDto {
  @IsString()
  @IsNotEmpty({ message: 'Nama lengkap wali wajib diisi' })
  @MaxLength(120)
  fullName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  phone?: string | null;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
