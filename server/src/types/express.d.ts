import "express";

export type UserRole = "user" | "admin" | "superadmin";

export interface JwtUserPayload {
  userId: string;
  role: UserRole;
  twoFactorVerified?: boolean;
}

declare module "express-serve-static-core" {
  interface Request {
    authUser?: JwtUserPayload;
  }
}