import { z } from 'zod';
import { DEFAULT_API_PORT, DEFAULT_LOCAL_HOST } from '../constants/app.js';

export const nodeEnvSchema = z.enum(['development', 'production', 'test']);

export const serverEnvSchema = z.object({
  NODE_ENV: nodeEnvSchema.default('development'),
  APP_NAME: z.string().trim().min(1).max(120).default('BGMI Analyst HQ'),
  HOST: z
    .string()
    .trim()
    .min(1)
    .default(DEFAULT_LOCAL_HOST)
    .refine(
      (value) => value === '127.0.0.1' || value === 'localhost' || value === '::1',
      'HOST must bind to a local loopback address (127.0.0.1, localhost, or ::1).',
    ),
  PORT: z.coerce
    .number()
    .int()
    .min(1)
    .max(65535)
    .default(DEFAULT_API_PORT),
  DATABASE_PATH: z.string().trim().min(1).default('storage/data/bgmi_analyst_hq.sqlite'),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;
export type NodeEnv = z.infer<typeof nodeEnvSchema>;
