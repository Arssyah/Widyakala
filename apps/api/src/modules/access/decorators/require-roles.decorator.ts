import { SetMetadata } from '@nestjs/common';

export const REQUIRE_ROLES_KEY = 'requireRoles';

/**
 * Requires the authenticated user to hold at least one of the specified role codes.
 */
export const RequireRoles = (...roleCodes: string[]) =>
  SetMetadata(REQUIRE_ROLES_KEY, roleCodes);
