import { ArrayUnique, IsArray, IsUUID } from 'class-validator';

export class SetRoleAppsDto {
  @IsArray()
  @ArrayUnique()
  @IsUUID('4', { each: true })
  appIds!: string[];
}
