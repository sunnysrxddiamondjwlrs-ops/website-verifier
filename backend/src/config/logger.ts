import fs from 'fs';
import path from 'path';
import winston from 'winston';
import { env } from '@/config/env';

const logsDir = path.resolve(__dirname, '../../logs');
fs.mkdirSync(logsDir, { recursive: true });

const { combine, timestamp, json, colorize, printf, errors } = winston.format;

const devFormat = combine(
  colorize(),
  timestamp({ format: 'HH:mm:ss' }),
  errors({ stack: true }),
  printf(({ level, message, timestamp: ts, stack }) => `${ts} ${level}: ${stack ?? message}`),
);

const prodFormat = combine(timestamp(), errors({ stack: true }), json());

export const logger = winston.createLogger({
  // In development surface http-level request logs; otherwise honour LOG_LEVEL.
  level: env.isDevelopment ? 'debug' : env.logLevel,
  format: env.isProduction ? prodFormat : devFormat,
  defaultMeta: { service: 'srx-backend' },
  transports: [
    new winston.transports.File({ filename: path.join(logsDir, 'error.log'), level: 'error' }),
    new winston.transports.File({ filename: path.join(logsDir, 'combined.log') }),
  ],
  exitOnError: false,
});

// Console output is intentionally limited to development (spec requirement).
if (env.isDevelopment) {
  logger.add(new winston.transports.Console({ format: devFormat }));
}

/** Bridges Morgan's text output into the structured Winston pipeline. */
export const httpLogStream = {
  write: (message: string): void => {
    logger.http(message.trim());
  },
};
