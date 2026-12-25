import { z } from 'zod';
import {
  entityIdSchema,
  isoDateSchema,
  nonEmptyTextSchema,
  optionalTextSchema,
  tournamentStatusSchema,
} from './entities.js';

export const TOURNAMENT_SORT_FIELDS = [
  'name',
  'startDate',
  'endDate',
  'status',
  'createdAt',
] as const;

export const SORT_ORDERS = ['asc', 'desc'] as const;

export const tournamentSortBySchema = z.enum(TOURNAMENT_SORT_FIELDS);
export const sortOrderSchema = z.enum(SORT_ORDERS);

export const tournamentIdParamSchema = z.object({
  id: entityIdSchema.regex(
    /^[a-zA-Z0-9_-]+$/,
    'Tournament ID may contain only letters, numbers, hyphens, and underscores.',
  ),
});

export const tournamentRecordSchema = z.object({
  id: entityIdSchema,
  name: nonEmptyTextSchema,
  organizer: z.string().nullable(),
  region: z.string().nullable(),
  format: z.string().nullable(),
  startDate: z.string().nullable(),
  endDate: z.string().nullable(),
  status: tournamentStatusSchema,
  description: z.string().nullable(),
  archivedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const tournamentSummarySchema = z.object({
  total: z.number().int().nonnegative(),
  active: z.number().int().nonnegative(),
  upcoming: z.number().int().nonnegative(),
  completed: z.number().int().nonnegative(),
  cancelled: z.number().int().nonnegative(),
  archived: z.number().int().nonnegative(),
});

export const tournamentPaginationSchema = z.object({
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});

export const tournamentListResponseSchema = z.object({
  items: z.array(tournamentRecordSchema),
  pagination: tournamentPaginationSchema,
  summary: tournamentSummarySchema,
  regions: z.array(z.string()),
});

export const tournamentListQuerySchema = z
  .object({
    search: z.string().trim().max(200).optional(),
    status: tournamentStatusSchema.optional(),
    region: z.string().trim().min(1).max(80).optional(),
    startDate: isoDateSchema.optional(),
    endDate: isoDateSchema.optional(),
    includeArchived: z
      .enum(['true', 'false'])
      .optional()
      .transform((value) => value === 'true'),
    sortBy: tournamentSortBySchema.default('startDate'),
    sortOrder: sortOrderSchema.default('desc'),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .refine(
    (data) => !data.startDate || !data.endDate || data.endDate >= data.startDate,
    {
      message: 'endDate cannot be earlier than startDate.',
      path: ['endDate'],
    },
  );

/**
 * Full-resource update payload for PUT /api/tournaments/:id.
 * All editable fields are explicitly accepted (nullable optional fields clear when null).
 */
export const updateTournamentInputSchema = z
  .object({
    name: nonEmptyTextSchema,
    organizer: optionalTextSchema(160).default(null),
    region: optionalTextSchema(80).default(null),
    format: optionalTextSchema(120).default(null),
    startDate: isoDateSchema.nullable().default(null),
    endDate: isoDateSchema.nullable().default(null),
    status: tournamentStatusSchema,
    description: optionalTextSchema(2000).default(null),
  })
  .refine(
    (data) => !data.startDate || !data.endDate || data.endDate >= data.startDate,
    {
      message: 'endDate cannot be earlier than startDate.',
      path: ['endDate'],
    },
  );

export const updateTournamentStatusInputSchema = z.object({
  status: tournamentStatusSchema,
});

export type TournamentSortBy = z.infer<typeof tournamentSortBySchema>;
export type SortOrder = z.infer<typeof sortOrderSchema>;
export type TournamentRecord = z.infer<typeof tournamentRecordSchema>;
export type TournamentSummary = z.infer<typeof tournamentSummarySchema>;
export type TournamentPagination = z.infer<typeof tournamentPaginationSchema>;
export type TournamentListResponse = z.infer<typeof tournamentListResponseSchema>;
export type TournamentListQuery = z.infer<typeof tournamentListQuerySchema>;
export type UpdateTournamentInput = z.infer<typeof updateTournamentInputSchema>;
export type UpdateTournamentStatusInput = z.infer<typeof updateTournamentStatusInputSchema>;
