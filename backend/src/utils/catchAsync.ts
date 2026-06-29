import type { NextFunction, Request, RequestHandler, Response } from 'express';

type AsyncHandler = (req: Request, res: Response, next: NextFunction) => Promise<unknown>;

/**
 * Wraps an async controller so any rejected promise is forwarded to the
 * centralized error middleware instead of crashing the process. Lets controllers
 * use plain `async/await` with no local try/catch boilerplate.
 */
export const catchAsync =
  (handler: AsyncHandler): RequestHandler =>
  (req, res, next): void => {
    handler(req, res, next).catch(next);
  };
