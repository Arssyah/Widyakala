import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateDeletionRequestDto {
  @IsUUID('4', { message: 'ID pengguna tidak valid' })
  targetUserId!: string;

  @IsString()
  @IsNotEmpty({ message: 'Alasan penghapusan wajib diisi' })
  @MaxLength(500)
  reason!: string;
}

export class DecideDeletionRequestDto {
  @IsIn(['approved', 'rejected'])
  decision!: 'approved' | 'rejected';

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
