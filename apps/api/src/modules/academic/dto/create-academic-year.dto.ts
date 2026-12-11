import { IsBoolean, IsDateString, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateAcademicYearDto {
  @IsString()
  @IsNotEmpty({ message: 'Nama tahun ajaran wajib diisi' })
  @MaxLength(32)
  name!: string;

  @IsDateString({}, { message: 'Tanggal mulai Semester Ganjil tidak valid' })
  ganjilStartsOn!: string;

  @IsDateString({}, { message: 'Tanggal selesai Semester Ganjil tidak valid' })
  ganjilEndsOn!: string;

  @IsDateString({}, { message: 'Tanggal mulai Semester Genap tidak valid' })
  genapStartsOn!: string;

  @IsDateString({}, { message: 'Tanggal selesai Semester Genap tidak valid' })
  genapEndsOn!: string;

  @IsOptional()
  @IsBoolean()
  activate?: boolean;
}
