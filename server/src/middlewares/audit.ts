import { NextFunction, Request, Response } from "express";
import { AuditLogModel } from "../models/AuditLog";

export function auditLogger(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();
  const userId = req.authUser?.userId;
  res.on("finish", () => {
    void AuditLogModel.create({
      user: userId as any,
      method: req.method,
      path: req.originalUrl,
      statusCode: res.statusCode,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
      action: `${req.method} ${req.path}`,
      createdAt: new Date()
    }).catch(() => {});
  });
  next();
}