import type { Response } from 'express';
import type { AppErrorDetail } from '@/utils/AppError';

export interface SuccessBody<T> {
  success: true;
  message: string;
  data: T;
}

export interface ErrorBody {
  success: false;
  message: string;
  errors: AppErrorDetail[];
}

/** Standard success envelope: `{ success, message, data }`. */
export const sendSuccess = <T>(
  res: Response,
  data: T,
  message = 'Success',
  statusCode = 200,
): Response<SuccessBody<T>> => res.status(statusCode).json({ success: true, message, data });

/** Standard error envelope: `{ success, message, errors }`. */
export const sendError = (
  res: Response,
  message: string,
  statusCode = 500,
  errors: AppErrorDetail[] = [],
): Response<ErrorBody> => res.status(statusCode).json({ success: false, message, errors });
