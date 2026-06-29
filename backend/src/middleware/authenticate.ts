import type { RequestHandler } from 'express';
import { authenticateApiKey } from '@/services/settings.service';
import { verifyToken } from '@/services/token.service';
import { AppError } from '@/utils/AppError';
import type { AuthenticatedRequest } from '@/types';

/**
 * Flexible authentication for the programmatic API surface: accepts either a
 * JWT `Authorization: Bearer <token>` (browser/session) or an
 * `x-api-key: srx_...` header (scripts/integrations). Either way `req.user` is
 * populated identically for downstream handlers.
 */
export const authenticate: RequestHandler = (req, _res, next) => {
  const authHeader = req.headers.authorization;

  if (authHeader?.startsWith('Bearer ')) {
    try {
      const token = authHeader.slice('Bearer '.length).trim();
      (req as AuthenticatedRequest).user = verifyToken(token, 'access');
      next();
    } catch (error) {
      next(error);
    }
    return;
  }

  const rawApiKey = req.headers['x-api-key'];
  const apiKey = Array.isArray(rawApiKey) ? rawApiKey[0] : rawApiKey;

  if (apiKey) {
    authenticateApiKey(apiKey)
      .then((principal) => {
        if (!principal) {
          next(AppError.unauthorized('Invalid API key'));
          return;
        }
        (req as AuthenticatedRequest).user = principal;
        next();
      })
      .catch(next);
    return;
  }

  next(AppError.unauthorized('Authentication required'));
};
