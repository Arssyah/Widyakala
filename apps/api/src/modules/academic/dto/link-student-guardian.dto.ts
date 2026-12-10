import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class LinkStudentGuardianDto {
  @IsUUID('4')
  studentId!: string;

  @IsUUID('4')
  guardianId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  relation?: string;
}
