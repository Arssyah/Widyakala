import { IsOptional, IsUUID, ValidateIf } from 'class-validator';

export class UpsertClassSubjectDto {
  @IsUUID('4')
  subjectId!: string;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsUUID('4')
  teacherId?: string | null;
}
