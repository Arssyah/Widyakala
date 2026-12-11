import { IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class UpdateTenantDto {
  @IsString()
  @IsNotEmpty({ message: 'Nama sekolah wajib diisi' })
  @MaxLength(120, { message: 'Nama sekolah maksimal 120 karakter' })
  name!: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Jenjang sekolah tidak boleh kosong' })
  @MaxLength(16, { message: 'Kode jenjang maksimal 16 karakter' })
  @Matches(/^[A-Za-z0-9-]+$/, {
    message: 'Kode jenjang hanya boleh berisi huruf, angka, dan tanda hubung',
  })
  levelCode?: string;
}
