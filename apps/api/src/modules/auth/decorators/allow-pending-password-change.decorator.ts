import { SetMetadata } from '@nestjs/common';

export const ALLOW_PENDING_PASSWORD_CHANGE_KEY = 'allowPendingPasswordChange';

/**
 * Marks endpoints that remain accessible while `user.mustChangePassword === true`
 * (e.g., `/auth/me`, `/auth/change-password`, `/auth/refresh`, `/auth/logout`).
 */
export const AllowPendingPasswordChange = () =>
  SetMetadata(ALLOW_PENDING_PASSWORD_CHANGE_KEY, true);
