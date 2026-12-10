export type UserType = 'student' | 'teacher' | 'guardian' | 'staff' | 'admin';

export interface UserProfile {
  id: string;
  loginId: string;
  userType: UserType;
  fullName: string;
  mustChangePassword: boolean;
  passwordChangeCount: number;
  maxPasswordChanges: number;
  roles: string[];
}

export interface PortalAppItem {
  id: string;
  code: string;
  name: string;
  isEnabled: boolean;
  isAllowed: boolean;
}

export interface UserSummary {
  id: string;
  loginId: string;
  userType: UserType;
  fullName: string;
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  roles: string[];
}

export interface RoleWithApps {
  id: string;
  code: string;
  name: string;
  appIds: string[];
}

export interface AppCatalogItem {
  id: string;
  code: string;
  name: string;
  isEnabled: boolean;
}

export interface UserAppOverrideInput {
  appId: string;
  isAllowed: boolean;
}

export function extractApiErrorMessage(err: unknown, fallback: string): string {
  if (!err || typeof err !== 'object') {
    return fallback;
  }

  const maybeFetchErr = err as {
    data?: { message?: string | string[]; code?: string };
    statusCode?: number;
    message?: string;
  };

  const apiMessage = maybeFetchErr.data?.message;
  if (Array.isArray(apiMessage) && apiMessage.length > 0) {
    return apiMessage.join(', ');
  }
  if (typeof apiMessage === 'string' && apiMessage.trim()) {
    return apiMessage;
  }
  if (maybeFetchErr.statusCode === 429) {
    return 'Terlalu banyak percobaan. Silakan tunggu sebentar dan coba lagi.';
  }
  if (typeof maybeFetchErr.message === 'string' && maybeFetchErr.message.trim()) {
    return fallback;
  }

  return fallback;
}

/**
 * Menentukan halaman awal setelah login: admin murni diarahkan ke Panel Admin (/admin),
 * sedangkan pengguna operasional (termasuk yang merangkap peran) masuk ke Portal Pengguna (/).
 */
export function resolveDefaultHomePath(roles: readonly string[]): string {
  if (roles.includes('admin') && roles.every((role) => role === 'admin')) {
    return '/admin';
  }
  return '/';
}
