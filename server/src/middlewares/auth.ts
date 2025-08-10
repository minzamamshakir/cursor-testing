import { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { verifyAccessToken } from "../utils/jwt";
import { ApiError } from "./error";
import { UserRole } from "../types/express";

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    const token = header?.startsWith("Bearer ") ? header.split(" ")[1] : undefined;
    if (!token) throw new ApiError(StatusCodes.UNAUTHORIZED, "Missing token");
    const payload = verifyAccessToken(token);
    req.authUser = payload;
    next();
  } catch (err) {
    next(new ApiError(StatusCodes.UNAUTHORIZED, "Invalid or expired token"));
  }
}

export function requireRoles(roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.authUser) return next(new ApiError(StatusCodes.UNAUTHORIZED, "Unauthenticated"));
    if (!roles.includes(req.authUser.role)) {
      return next(new ApiError(StatusCodes.FORBIDDEN, "Insufficient permissions"));
    }
    next();
  };
}