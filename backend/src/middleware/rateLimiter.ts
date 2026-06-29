import rateLimit from 'express-rate-limit';
import { env } from '@/config/env';
import { sendError } from '@/utils/apiResponse';

/** Global limiter applied to the whole `/api` surface. */
export const apiRateLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  limit: env.rateLimit.max,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, res) => sendError(res, 'Too many requests, please try again later.', 429),
});

/**
 * Stricter limiter intended for sensitive auth endpoints (login/register) to
 * blunt credential-stuffing. Wired up in the auth module (Step 2).
 */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req, res) =>
    sendError(res, 'Too many authentication attempts, please try again later.', 429),
});
