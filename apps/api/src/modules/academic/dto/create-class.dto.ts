import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

export class CreateClassDto {
  @IsUUID('4')
  academicYearId!: string;

  @IsString()
  @IsNotEmpty({ message: 'Nama kelas wajib diisi' })
  @MaxLength(32)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  levelCode?: string;

  @IsInt()
  @Min(1)
  @Max(12)
  gradeNumber!: number;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsUUID('4')
  homeroomTeacherId?: string | null;
}
