import type { RequestHandler } from 'express';
import { filterXSS } from 'xss';

const sanitizeValue = (value: unknown): unknown => {
  if (typeof value === 'string') {
    return filterXSS(value);
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, val]) => [
        key,
        sanitizeValue(val),
      ]),
    );
  }
  return value;
};

/**
 * Recursively strips XSS vectors from the request body. Query/params are left
 * untouched (they are read-only in newer Express and rarely carry HTML); body
 * is where user-authored content arrives.
 */
export const xssSanitizer: RequestHandler = (req, _res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  next();
};
