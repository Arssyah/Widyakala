import {
  IsIn,
  IsOptional,
  IsString,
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

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @MaxLength(64)
  loginId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  fullName?: string;

  @IsOptional()
  @IsIn(USER_TYPES)
  userType?: UserType;
}
