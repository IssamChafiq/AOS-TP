import { z } from 'zod';

/**
 * Schéma de validation des variables d'environnement du service Mission
 */
const ConfigSchema = z.object({
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().default('postgresql://polyshop:polyshop@localhost:5432/mission'),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  EVENTS_STREAM: z.string().default('polyshop:events'),
  JWT_SECRET: z
    .string()
    .min(32, 'JWT_SECRET must be at least 32 characters long')
    .default('polyshop-super-secret-jwt-key-min-32-characters'),
  JWT_ISSUER: z.string().default('polyshop-auth'),
  CORS_ORIGINS: z.string().default('http://localhost:5173'),
  LOG_LEVEL: z.string().default('info'),
  INVENTORY_URL: z.string().default('http://inventory:3000'),
  HTTP_TIMEOUT_MS: z.coerce.number().default(2000),
  HTTP_RETRIES: z.coerce.number().default(2),
  ATTACKS_PER_TURN: z.coerce.number().int().min(1).default(2),
  BASE_INCOME: z.coerce.number().int().min(0).default(100),
  TURN_MIN_SECONDS: z.coerce.number().int().min(0).default(30),
  // Conseiller tactique (LLM, optionnel) : vide = désactivé
  ADVISOR_URL: z.string().optional(),
  ADVISOR_API_KEY: z.string().optional(),
  ADVISOR_MODEL: z.string().default('gpt-4o-mini'),
  ADVISOR_TIMEOUT_MS: z.coerce.number().int().min(1).default(3000),
});

export type Config = z.infer<typeof ConfigSchema>;

export function loadConfig(): Config {
  const result = ConfigSchema.safeParse(process.env);
  if (!result.success) {
    console.error('Invalid environment variables:', result.error.format());
    throw new Error('Invalid environment configuration');
  }
  return result.data;
}

export const config = loadConfig();
