import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  HOST: z.string().default('0.0.0.0'),
  TIMEZONE: z.string().default('Asia/Kolkata'),
  DATABASE_URL: z.string().default('postgresql://postgres:postgres@localhost:5432/campus_erp?schema=public'),
  JWT_SECRET: z.string().min(16).default('campus_erp_dev_super_secret_jwt_key_at_least_32_chars_long'),
  JWT_EXPIRES_IN: z.string().default('15m'),
  REFRESH_TOKEN_SECRET: z.string().min(16).default('campus_erp_dev_super_secret_refresh_key_at_least_32_chars_long'),
  REFRESH_TOKEN_EXPIRES_IN: z.string().default('7d'),
  CORS_ORIGIN: z.string().default('*'),
  RATE_LIMIT_MAX: z.coerce.number().default(120),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(60000),
  REDIS_URL: z.string().optional(),
});

export type EnvConfig = z.infer<typeof envSchema>;

let parsedEnv: EnvConfig;
try {
  parsedEnv = envSchema.parse(process.env);
} catch (error) {
  if (error instanceof z.ZodError) {
    console.error('Invalid environment configuration:', error.format());
  } else {
    console.error('Failed to parse environment variables:', error);
  }
  // Fall back to defaults in dev/test
  parsedEnv = envSchema.parse({});
}

export const env = parsedEnv;
