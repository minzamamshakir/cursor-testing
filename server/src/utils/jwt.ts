import jwt, { Secret, SignOptions } from "jsonwebtoken";
import { env } from "../config/env";
import { JwtUserPayload } from "../types/express";

export function signAccessToken(payload: JwtUserPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET as Secret, { expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions["expiresIn"] });
}

export function signRefreshToken(payload: JwtUserPayload & { tokenId: string }): string {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET as Secret, { expiresIn: env.JWT_REFRESH_EXPIRES_IN as SignOptions["expiresIn"] });
}

export function verifyAccessToken(token: string): JwtUserPayload {
  return jwt.verify(token, env.JWT_ACCESS_SECRET as Secret) as JwtUserPayload;
}

export function verifyRefreshToken<T extends object>(token: string): T {
  return jwt.verify(token, env.JWT_REFRESH_SECRET as Secret) as T;
}