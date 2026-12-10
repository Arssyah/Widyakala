import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import type { AttendanceStatus } from '../entities/attendance-record.entity.js';

export class StudentAttendanceEntryDto {
  @IsUUID('4')
  studentId!: string;

  @IsIn(['hadir', 'sakit', 'izin', 'alpa'])
  status!: AttendanceStatus;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;
}

export class RecordClassAttendanceDto {
  @IsUUID('4')
  classId!: string;

  @IsDateString({}, { message: 'Tanggal absensi tidak valid' })
  date!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => StudentAttendanceEntryDto)
  entries!: StudentAttendanceEntryDto[];
}
