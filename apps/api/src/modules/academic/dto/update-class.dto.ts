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

export class UpdateClassDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Nama kelas tidak boleh kosong' })
  @MaxLength(32)
  name?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(12)
  gradeNumber?: number;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsUUID('4')
  homeroomTeacherId?: string | null;
}
