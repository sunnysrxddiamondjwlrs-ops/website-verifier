import type { Request, RequestHandler } from 'express';
import type { ZodTypeAny } from 'zod';

export interface RequestSchemas {
  body?: ZodTypeAny;
  params?: ZodTypeAny;
  query?: ZodTypeAny;
}

/**
 * Generic Zod validation middleware. Validates any combination of body/params/
 * query, reassigns the parsed (coerced/sanitized) values back onto the request,
 * and forwards `ZodError` to the centralized error handler on failure.
 */
export const validate =
  (schemas: RequestSchemas): RequestHandler =>
  (req, _res, next) => {
    try {
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }
      if (schemas.params) {
        req.params = schemas.params.parse(req.params) as Request['params'];
      }
      if (schemas.query) {
        req.query = schemas.query.parse(req.query) as Request['query'];
      }
      next();
    } catch (error) {
      next(error);
    }
  };
