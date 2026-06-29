import type { Server } from 'http';
import { createApp } from '@/app';
import { connectDatabase, disconnectDatabase } from '@/config/database';
import { configureDns } from '@/config/dns';
import { env } from '@/config/env';
import { logger } from '@/config/logger';

const SHUTDOWN_TIMEOUT_MS = 10_000;

const startServer = async (): Promise<void> => {
  // Must run before any DNS-dependent work (Mongo SRV lookup, outbound HTTP).
  configureDns();
  await connectDatabase();

  const app = createApp();
  const server: Server = app.listen(env.port, () => {
    logger.info(`🚀 SRX backend running on http://127.0.0.1:${env.port} [${env.nodeEnv}]`);
  });

  const shutdown = (signal: string): void => {
    logger.info(`${signal} received — shutting down gracefully...`);

    const forceExit = setTimeout(() => {
      logger.error('Could not close connections in time, forcing shutdown');
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);
    forceExit.unref();

    server.close(() => {
      void disconnectDatabase().finally(() => {
        logger.info('HTTP server and database connections closed.');
        process.exit(0);
      });
    });
  };

  (['SIGINT', 'SIGTERM'] as const).forEach((signal) =>
    process.on(signal, () => shutdown(signal)),
  );

  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled promise rejection', reason as Error);
  });

  process.on('uncaughtException', (error: Error) => {
    logger.error('Uncaught exception — exiting', error);
    process.exit(1);
  });
};

void startServer().catch((error: unknown) => {
  logger.error('Failed to start server', error as Error);
  process.exit(1);
});
