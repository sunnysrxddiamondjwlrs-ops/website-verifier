import cors from 'cors';
import express, { type Express } from 'express';
import mongoSanitize from 'express-mongo-sanitize';
import helmet from 'helmet';
import { env } from '@/config/env';
import { errorHandler, notFoundHandler } from '@/middleware/errorHandler';
import { apiRateLimiter } from '@/middleware/rateLimiter';
import { requestLogger } from '@/middleware/requestLogger';
import { xssSanitizer } from '@/middleware/sanitize';
import { apiRouter } from '@/routes';

/**
 * Builds the Express application. Exported as a factory (rather than a singleton)
 * so it can be instantiated cleanly inside integration tests without booting a
 * real HTTP server.
 */
export const createApp = (): Express => {
  const app = express();

  // Behind a reverse proxy/load balancer in production — required for correct
  // client IPs (rate limiting) and secure-cookie handling.
  app.set('trust proxy', 1);

  // --- Security middleware ---
  app.use(helmet());
  app.use(cors({ origin: env.frontendUrl, credentials: true }));

  // --- Body parsing (bounded to mitigate payload-based DoS) ---
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // --- Input hardening ---
  app.use(mongoSanitize());
  app.use(xssSanitizer);

  // --- Observability ---
  app.use(requestLogger);

  // --- API ---
  app.use('/api', apiRateLimiter, apiRouter);

  // --- Terminal handlers (order matters: 404 then error) ---
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
