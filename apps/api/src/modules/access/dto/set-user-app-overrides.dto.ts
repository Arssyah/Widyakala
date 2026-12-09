import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsUUID, ValidateNested } from 'class-validator';

export class UserAppOverrideItemDto {
  @IsUUID('4')
  appId!: string;

  @IsBoolean()
  isAllowed!: boolean;
}

export class SetUserAppOverridesDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UserAppOverrideItemDto)
  overrides!: UserAppOverrideItemDto[];
}
