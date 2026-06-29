import type { ErrorRequestHandler, RequestHandler } from 'express';
import { MulterError } from 'multer';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { env } from '@/config/env';
import { logger } from '@/config/logger';
import { AppError, type AppErrorDetail } from '@/utils/AppError';
import { sendError } from '@/utils/apiResponse';

interface MongoServerError extends Error {
  code?: number;
  keyValue?: Record<string, unknown>;
}

const isDuplicateKeyError = (error: unknown): error is MongoServerError =>
  typeof error === 'object' &&
  error !== null &&
  (error as MongoServerError).code === 11000;

/** Terminal 404 handler — any unmatched route lands here. */
export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(AppError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
};

/**
 * Centralized error handler. Normalizes the many error shapes (AppError, Zod,
 * Mongoose validation/cast, duplicate-key, unknown) into the standard error
 * envelope, logs appropriately, and never leaks internals in production.
 */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let statusCode = 500;
  let message = 'Internal server error';
  let errors: AppErrorDetail[] = [];

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    message = 'Validation failed';
    errors = err.issues.map((issue) => ({
      field: issue.path.join('.') || undefined,
      message: issue.message,
    }));
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((detail) => ({
      field: detail.path,
      message: detail.message,
    }));
  } else if (err instanceof MulterError) {
    statusCode = 400;
    message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file is too large (max 25MB)'
        : `File upload error: ${err.message}`;
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid value for "${err.path}"`;
  } else if (isDuplicateKeyError(err)) {
    statusCode = 409;
    const field = Object.keys(err.keyValue ?? {})[0] ?? 'field';
    message = `Duplicate value for "${field}"`;
    errors = [{ field, message: `${field} already exists` }];
  } else if (err instanceof Error && err.message) {
    message = err.message;
  }

  if (statusCode >= 500) {
    logger.error(err instanceof Error ? (err.stack ?? err.message) : String(err));
  } else {
    logger.warn(`${statusCode} ${message}`);
  }

  // Never expose internal failure details to clients in production.
  const clientMessage =
    statusCode >= 500 && env.isProduction ? 'Internal server error' : message;

  return sendError(res, clientMessage, statusCode, errors);
};
