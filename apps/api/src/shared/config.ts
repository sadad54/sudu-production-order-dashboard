import { z } from 'zod';

/**
 * Typed application configuration, read from environment variables exactly once at start-up.
 * Everything else receives an AppConfig object instead of reading process.env directly, which
 * keeps configuration explicit and makes tests independent of the machine they run on.
 */
export interface AppConfig {
  nodeEnv: 'development' | 'test' | 'production';
  port: number;
  databasePath: string;
  jwtSecret: string;
  jwtExpiresInSeconds: number;
  corsOrigins: string[];
}

const MIN_PRODUCTION_SECRET_LENGTH = 32;
const DEV_FALLBACK_SECRET = 'dev-only-insecure-secret';
const EIGHT_HOURS_IN_SECONDS = 8 * 60 * 60;

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
  DATABASE_PATH: z.string().min(1).default('./data/dev.db'),
  JWT_SECRET: z.string().optional(),
  JWT_EXPIRES_IN_SECONDS: z.coerce.number().int().positive().default(EIGHT_HOURS_IN_SECONDS),
  CORS_ORIGINS: z.string().default('http://localhost:5173'),
});

function resolveJwtSecret(nodeEnv: AppConfig['nodeEnv'], secret: string | undefined): string {
  if (nodeEnv !== 'production') return secret || DEV_FALLBACK_SECRET;

  if (!secret || secret.length < MIN_PRODUCTION_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET must be set to at least ${MIN_PRODUCTION_SECRET_LENGTH} characters in production`,
    );
  }
  return secret;
}

export function loadConfig(env: NodeJS.ProcessEnv): AppConfig {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    const problems = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
    throw new Error(`Invalid environment configuration — ${problems.join('; ')}`);
  }
  const vars = result.data;

  return {
    nodeEnv: vars.NODE_ENV,
    port: vars.PORT,
    databasePath: vars.DATABASE_PATH,
    jwtSecret: resolveJwtSecret(vars.NODE_ENV, vars.JWT_SECRET),
    jwtExpiresInSeconds: vars.JWT_EXPIRES_IN_SECONDS,
    corsOrigins: vars.CORS_ORIGINS.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  };
}
