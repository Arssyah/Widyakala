import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateSubjectDto {
  @IsString()
  @IsNotEmpty({ message: 'Kode mata pelajaran wajib diisi' })
  @MaxLength(24)
  code!: string;

  @IsString()
  @IsNotEmpty({ message: 'Nama mata pelajaran wajib diisi' })
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  levelCode?: string;
}
