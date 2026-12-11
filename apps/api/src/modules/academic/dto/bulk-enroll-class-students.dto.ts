import { ArrayNotEmpty, IsArray, IsDateString, IsOptional, IsUUID } from 'class-validator';

export class BulkEnrollClassStudentsDto {
  @IsArray({ message: 'Daftar murid harus berupa array' })
  @ArrayNotEmpty({ message: 'Pilih minimal satu murid' })
  @IsUUID('4', { each: true, message: 'ID murid tidak valid' })
  studentIds!: string[];

  @IsOptional()
  @IsDateString({}, { message: 'Tanggal masuk kelas tidak valid' })
  joinedOn?: string;
}
