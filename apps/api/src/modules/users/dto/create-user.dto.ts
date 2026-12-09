import {
  ArrayUnique,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import type { UserType } from '../entities/user.entity.js';

const USER_TYPES: readonly UserType[] = [
  'student',
  'teacher',
  'guardian',
  'staff',
  'admin',
];

export class CreateUserDto {
  @IsString()
  @IsNotEmpty({ message: 'ID login wajib diisi' })
  @MaxLength(64)
  loginId!: string;

  @IsIn(USER_TYPES)
  userType!: UserType;

  @IsString()
  @IsNotEmpty({ message: 'Nama lengkap wajib diisi' })
  @MaxLength(150)
  fullName!: string;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsUUID('4', { each: true })
  roleIds?: string[];
}
