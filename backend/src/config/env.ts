import path from 'path';
import dotenv from 'dotenv';
import { z } from 'zod';

/**
 * Single source of truth for runtime configuration.
 *
 * `.env` lives at the repo root (shared by backend + frontend). Both the dev
 * (`src/`) and compiled (`dist/`) trees sit one level under `backend/`, so the
 * relative path to the root `.env` is identical in either case.
 */
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4001),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  MONGODB_DB_NAME: z.string().default('srx_suite'),
  FRONTEND_URL: z.string().url().default('http://127.0.0.1:5173'),

  // Optional comma-separated DNS resolvers. Needed on some Windows/VPN setups
  // where Node's bundled c-ares resolver cannot read the system DNS config and
  // fails SRV lookups (mongodb+srv) with ECONNREFUSED. Leave empty to use the OS.
  DNS_SERVERS: z.string().optional(),

  JWT_ACCESS_SECRET: z.string().min(16, 'JWT_ACCESS_SECRET must be at least 16 characters'),
  JWT_REFRESH_SECRET: z.string().min(16, 'JWT_REFRESH_SECRET must be at least 16 characters'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),

  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(15 * 60 * 1000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),

  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'http', 'debug']).default('info'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // The logger depends on this module, so it cannot be used here. Fail fast.
  // eslint-disable-next-line no-console
  console.error('❌ Invalid environment configuration:');
  // eslint-disable-next-line no-console
  console.error(JSON.stringify(parsed.error.flatten().fieldErrors, null, 2));
  process.exit(1);
}

const data = parsed.data;

export const env = {
  nodeEnv: data.NODE_ENV,
  isProduction: data.NODE_ENV === 'production',
  isDevelopment: data.NODE_ENV === 'development',
  isTest: data.NODE_ENV === 'test',
  port: data.PORT,
  mongoUri: data.MONGODB_URI,
  mongoDbName: data.MONGODB_DB_NAME,
  frontendUrl: data.FRONTEND_URL,
  dnsServers: data.DNS_SERVERS
    ? data.DNS_SERVERS.split(',')
        .map((server) => server.trim())
        .filter(Boolean)
    : [],
  jwt: {
    accessSecret: data.JWT_ACCESS_SECRET,
    refreshSecret: data.JWT_REFRESH_SECRET,
    accessExpiresIn: data.JWT_ACCESS_EXPIRES_IN,
    refreshExpiresIn: data.JWT_REFRESH_EXPIRES_IN,
  },
  bcryptSaltRounds: data.BCRYPT_SALT_ROUNDS,
  rateLimit: {
    windowMs: data.RATE_LIMIT_WINDOW_MS,
    max: data.RATE_LIMIT_MAX,
  },
  logLevel: data.LOG_LEVEL,
} as const;
