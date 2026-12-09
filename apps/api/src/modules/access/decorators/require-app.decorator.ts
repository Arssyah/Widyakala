import { SetMetadata } from '@nestjs/common';

export const REQUIRE_APP_KEY = 'requireApp';

/**
 * Requires effective backend access to the specified portal application code.
 */
export const RequireApp = (appCode: string) => SetMetadata(REQUIRE_APP_KEY, appCode);
