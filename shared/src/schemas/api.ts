import { z } from 'zod';
import { MAP_IDS } from '../constants/maps.js';
import { nodeEnvSchema } from './config.js';

export const databaseDriverStatusSchema = z.object({
  driver: z.enum(['better-sqlite3', 'node:sqlite', 'none']),
  status: z.enum(['ready', 'unavailable', 'error']),
  experimental: z.boolean(),
  sqliteVersion: z.string().nullable(),
});

export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  appName: z.string().min(1),
  environment: nodeEnvSchema,
  timestamp: z.iso.datetime(),
});

export const systemInfoResponseSchema = z.object({
  appName: z.string().min(1),
  apiVersion: z.string().min(1),
  nodeVersion: z.string().min(1),
  localFirstMode: z.literal(true),
  database: databaseDriverStatusSchema,
});

export const mapCatalogEntrySchema = z.object({
  id: z.enum(MAP_IDS),
  name: z.string().min(1),
  sortOrder: z.number().int().positive(),
  isCustom: z.boolean(),
});

export const mapCatalogResponseSchema = z.object({
  maps: z.array(mapCatalogEntrySchema),
  total: z.number().int().nonnegative(),
});

export const apiErrorResponseSchema = z.object({
  error: z.object({
    code: z.string().min(1),
    message: z.string().min(1),
    details: z.unknown().optional(),
  }),
  requestId: z.string().min(1).optional(),
  timestamp: z.iso.datetime(),
});
