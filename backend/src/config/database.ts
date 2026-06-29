import mongoose from 'mongoose';
import { env } from '@/config/env';
import { logger } from '@/config/logger';

/**
 * Establishes the MongoDB connection. Connection lifecycle events are logged
 * once here so individual models never have to worry about it.
 */
export const connectDatabase = async (): Promise<void> => {
  mongoose.set('strictQuery', true);

  mongoose.connection.on('connected', () => logger.info('🗄️  MongoDB connected'));
  mongoose.connection.on('error', (error: Error) =>
    logger.error('MongoDB connection error', error),
  );
  mongoose.connection.on('disconnected', () => logger.warn('MongoDB disconnected'));

  await mongoose.connect(env.mongoUri, {
    dbName: env.mongoDbName, // pin the DB name regardless of what the URI specifies
    serverSelectionTimeoutMS: 10_000,
    autoIndex: !env.isProduction, // build indexes automatically outside production
  });
};

export const disconnectDatabase = async (): Promise<void> => {
  await mongoose.connection.close();
};
