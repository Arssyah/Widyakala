import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import type { ReportPeriod } from '../entities/grading-period.entity.js';

export class UpsertKkmDto {
  @IsUUID('4')
  academicYearId!: string;

  @IsUUID('4')
  subjectId!: string;

  @IsInt()
  @Min(1)
  @Max(12)
  gradeNumber!: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  kkm!: number;
}

export class SetPeriodLockDto {
  @IsUUID('4')
  semesterId!: string;

  @IsIn(['mid', 'final'])
  period!: ReportPeriod;

  @IsBoolean()
  isLocked!: boolean;
}

export class StudentGradeEntryDto {
  @IsUUID('4')
  studentId!: string;

  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsNumber()
  @Min(0)
  @Max(100)
  score?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  descriptiveNote?: string;
}

export class SaveGradesDto {
  @IsUUID('4')
  semesterId!: string;

  @IsUUID('4')
  classSubjectId!: string;

  @IsIn(['mid', 'final'])
  period!: ReportPeriod;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => StudentGradeEntryDto)
  entries!: StudentGradeEntryDto[];
}

export class SaveHomeroomNoteDto {
  @IsUUID('4')
  semesterId!: string;

  @IsUUID('4')
  classId!: string;

  @IsUUID('4')
  studentId!: string;

  @IsIn(['mid', 'final'])
  period!: ReportPeriod;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  homeroomNote?: string;
}

export class FinalizeClassReportsDto {
  @IsUUID('4')
  semesterId!: string;

  @IsUUID('4')
  classId!: string;

  @IsIn(['mid', 'final'])
  period!: ReportPeriod;
}
