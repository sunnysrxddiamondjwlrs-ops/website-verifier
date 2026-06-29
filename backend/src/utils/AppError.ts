export interface AppErrorDetail {
  field?: string;
  message: string;
}

/**
 * Operational error type carried through the request pipeline. Anything that is
 * an `AppError` is considered a known, expected failure and is safe to surface
 * to the client; everything else is treated as an unexpected 500.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly errors: AppErrorDetail[];

  constructor(message: string, statusCode = 500, errors: AppErrorDetail[] = []) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    this.errors = errors;
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message: string, errors: AppErrorDetail[] = []): AppError {
    return new AppError(message, 400, errors);
  }

  static unauthorized(message = 'Unauthorized'): AppError {
    return new AppError(message, 401);
  }

  static forbidden(message = 'Forbidden'): AppError {
    return new AppError(message, 403);
  }

  static notFound(message = 'Resource not found'): AppError {
    return new AppError(message, 404);
  }

  static conflict(message: string, errors: AppErrorDetail[] = []): AppError {
    return new AppError(message, 409, errors);
  }

  static internal(message = 'Internal server error'): AppError {
    return new AppError(message, 500);
  }
}
