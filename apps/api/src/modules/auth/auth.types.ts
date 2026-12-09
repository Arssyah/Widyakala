import type { UserType } from '../users/entities/user.entity.js';

export const ACCESS_TOKEN_COOKIE = 'access_token';
export const REFRESH_TOKEN_COOKIE = 'refresh_token';

export interface AccessTokenPayload {
  sub: string;
  sid: string;
  loginId: string;
  userType: UserType;
}

export interface AuthenticatedUser {
  id: string;
  sessionId: string;
  loginId: string;
  userType: UserType;
  fullName: string;
  mustChangePassword: boolean;
}

export interface PublicUserView {
  id: string;
  loginId: string;
  userType: UserType;
  fullName: string;
  mustChangePassword: boolean;
  roles: string[];
}

export interface RequestMetadata {
  ip: string | null;
  userAgent: string | null;
}

export interface IssuedAuthResult {
  user: PublicUserView;
  accessToken: string;
  refreshToken: string;
}
