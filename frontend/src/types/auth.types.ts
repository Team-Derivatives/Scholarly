export type UserRole = "ADMIN" | "INSTRUCTOR" | "STUDENT";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  bio?: string | null;
  image?: string | null;
  emailVerified?: boolean;
  isActive?: boolean;
  provider?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface JWTPayload {
  sub?: string;
  id?: string;
  userId?: string;
  email?: string;
  role?: UserRole | string;
  iat?: number;
  exp?: number;
}

export interface SessionRecord {
  id: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  location?: string | null;
  isCurrent?: boolean;
  current?: boolean;
  expiresAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SignUpPayload {
  name: string;
  email: string;
  password: string;
  role?: Exclude<UserRole, "ADMIN">;
}

export interface VerifyEmailOtpPayload {
  email: string;
  otp: string;
}

export interface SignInPayload {
  email: string;
  password: string;
}

export interface GoogleAuthPayload {
  callbackURL: string;
  errorCallbackURL?: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  email: string;
  otp: string;
  newPassword: string;
}

export interface AuthSessionData {
  user: User;
  accessToken?: string;
  refreshToken?: string;
  isNewUser?: boolean;
}

export interface RefreshTokenData {
  accessToken: string;
  refreshToken?: string;
}
