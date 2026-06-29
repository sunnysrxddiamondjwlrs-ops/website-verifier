import morgan from 'morgan';
import { env } from '@/config/env';
import { httpLogStream } from '@/config/logger';

/**
 * HTTP request logging. Uses the verbose `combined` format in production and the
 * concise `dev` format otherwise, streaming everything through Winston. Disabled
 * during tests to keep output clean.
 */
export const requestLogger = morgan(env.isProduction ? 'combined' : 'dev', {
  stream: httpLogStream,
  skip: () => env.isTest,
});
