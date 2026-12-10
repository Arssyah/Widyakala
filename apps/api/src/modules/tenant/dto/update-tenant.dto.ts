import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class UpdateTenantDto {
  @IsString()
  @IsNotEmpty({ message: 'Nama sekolah wajib diisi' })
  @MaxLength(120, { message: 'Nama sekolah maksimal 120 karakter' })
  name!: string;
}
