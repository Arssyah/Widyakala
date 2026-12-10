import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateTeacherDto {
  @IsString()
  @IsNotEmpty({ message: 'NIP / ID guru wajib diisi' })
  @MaxLength(64)
  loginId!: string;

  @IsString()
  @IsNotEmpty({ message: 'Nama lengkap guru wajib diisi' })
  @MaxLength(150)
  fullName!: string;
}
