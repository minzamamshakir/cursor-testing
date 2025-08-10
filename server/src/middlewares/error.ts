import { NextFunction, Request, Response } from "express";
import { StatusCodes, getReasonPhrase } from "http-status-codes";

export class ApiError extends Error {
  statusCode: number;
  details?: unknown;
  constructor(statusCode: number, message?: string, details?: unknown) {
    super(message || getReasonPhrase(statusCode));
    this.statusCode = statusCode;
    this.details = details;
  }
}

export function notFoundHandler(req: Request, res: Response) {
  res.status(StatusCodes.NOT_FOUND).json({ message: "Route not found" });
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  if (res.headersSent) return;

  const isApiError = err instanceof ApiError;
  const statusCode = isApiError ? err.statusCode : StatusCodes.INTERNAL_SERVER_ERROR;
  const message = isApiError ? err.message : getReasonPhrase(StatusCodes.INTERNAL_SERVER_ERROR);

  res.status(statusCode).json({ message, ...(isApiError && err.details ? { details: err.details } : {}) });
}