import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { MulterError } from "multer";

export class AppError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number = 500) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
  }
}

const normalizeError = (err: any): { statusCode: number; message: string } => {
  if (err instanceof mongoose.Error.ValidationError || err instanceof mongoose.Error.CastError) {
    return { statusCode: 400, message: err.message };
  }
  if (err instanceof MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") return { statusCode: 413, message: "file is too large" };
    if (err.code === "LIMIT_FILE_COUNT") return { statusCode: 413, message: "too many files" };
    return { statusCode: 400, message: err.message };
  }
  if (err?.code === 11000) return { statusCode: 409, message: "resource already exists" };
  if (err?.name === "NoSuchKey") return { statusCode: 404, message: "file not found" };

  if (Number.isInteger(err?.statusCode) && err.statusCode >= 400 && err.statusCode < 600) {
    return { statusCode: err.statusCode, message: err.message };
  }
  return { statusCode: 500, message: "internal server error" };
};

export const globalErrorHandling = (err: any, req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) return next(err);

  const { statusCode, message } = normalizeError(err);
  if (statusCode >= 500) console.error(err);

  res.status(statusCode).json({
    message,
    statusCode,
    ...(process.env.NODE_ENV === "development" && { stack: err?.stack }),
  });
};
