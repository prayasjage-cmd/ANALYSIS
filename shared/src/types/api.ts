import type { z } from 'zod';
import type {
  apiErrorResponseSchema,
  databaseDriverStatusSchema,
  healthResponseSchema,
  mapCatalogResponseSchema,
  systemInfoResponseSchema,
} from '../schemas/api.js';

export type DatabaseDriverStatus = z.infer<typeof databaseDriverStatusSchema>;
export type HealthResponse = z.infer<typeof healthResponseSchema>;
export type SystemInfoResponse = z.infer<typeof systemInfoResponseSchema>;
export type MapCatalogResponse = z.infer<typeof mapCatalogResponseSchema>;
export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>;
