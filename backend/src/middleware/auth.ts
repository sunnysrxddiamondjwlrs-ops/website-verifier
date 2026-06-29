import type { RequestHandler } from 'express';
import { verifyToken } from '@/services/token.service';
import { AppError } from '@/utils/AppError';
import type { AuthenticatedRequest, UserRole } from '@/types';

/**
 * Authentication guard. Requires a valid `Bearer` access token, then attaches
 * the decoded payload to `req.user` for downstream handlers.
 */
export const protect: RequestHandler = (req, _res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw AppError.unauthorized('Authentication required');
    }

    const token = header.slice('Bearer '.length).trim();
    (req as AuthenticatedRequest).user = verifyToken(token, 'access');
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Authorization guard. Use after `protect` to restrict a route to specific
 * roles, e.g. `authorize('admin')`.
 */
export const authorize =
  (...roles: UserRole[]): RequestHandler =>
  (req, _res, next) => {
    const { user } = req as AuthenticatedRequest;
    if (!user) {
      next(AppError.unauthorized('Authentication required'));
      return;
    }
    if (!roles.includes(user.role)) {
      next(AppError.forbidden('You do not have permission to perform this action'));
      return;
    }
    next();
  };
