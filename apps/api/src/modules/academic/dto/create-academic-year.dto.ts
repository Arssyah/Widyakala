import { IsBoolean, IsDateString, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateAcademicYearDto {
  @IsString()
  @IsNotEmpty({ message: 'Nama tahun ajaran wajib diisi' })
  @MaxLength(32)
  name!: string;

  @IsDateString({}, { message: 'Tanggal mulai tidak valid' })
  startsOn!: string;

  @IsDateString({}, { message: 'Tanggal selesai tidak valid' })
  endsOn!: string;

  @IsOptional()
  @IsBoolean()
  activate?: boolean;
}
