import { IsDateString, IsOptional, IsUUID } from 'class-validator';

export class EnrollClassStudentDto {
  @IsUUID('4')
  studentId!: string;

  @IsOptional()
  @IsDateString({}, { message: 'Tanggal bergabung tidak valid' })
  joinedOn?: string;
}
