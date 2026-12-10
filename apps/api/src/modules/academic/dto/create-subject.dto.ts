import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateSubjectDto {
  @IsString()
  @IsNotEmpty({ message: 'Kode mata pelajaran wajib diisi' })
  @MaxLength(32)
  code!: string;

  @IsString()
  @IsNotEmpty({ message: 'Nama mata pelajaran wajib diisi' })
  @MaxLength(120)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  levelCode?: string;
}
