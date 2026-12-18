
import type {
  RegisterInput,
  LoginInput,
  GoogleLoginInput,
} from "./auth.validation.js";


export type RegisterRequest = RegisterInput;

export type LoginRequest = LoginInput;

export type GoogleLoginRequest = GoogleLoginInput;

// User role
export type UserRole = "ADMIN" | "INSTRUCTOR" | "STUDENT";


export interface AuthUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: UserRole;
  emailVerified: boolean;
}

// API response
export interface AuthResponse {
  success: boolean;
  message: string;
  data?: {
    user?: AuthUser;
  };
}
