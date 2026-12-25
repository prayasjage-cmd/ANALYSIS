import { z } from 'zod';
import { MAP_IDS } from '../constants/maps.js';

export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected date in YYYY-MM-DD format.')
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
  }, 'Invalid calendar date.');

export const entityIdSchema = z.string().trim().min(1).max(120);

export const nonEmptyTextSchema = z.string().trim().min(1).max(200);

export const optionalTextSchema = (max = 500) =>
  z.string().trim().min(1).max(max).nullable();

export const localAssetPathSchema = z
  .string()
  .trim()
  .min(1)
  .max(400)
  .refine(
    (value) => !/^https?:\/\//i.test(value),
    'Asset paths must reference local files, not remote URLs.',
  )
  .nullable();

export const TOURNAMENT_STATUSES = ['upcoming', 'active', 'completed', 'cancelled'] as const;
export const MATCH_STATUSES = ['planned', 'in_progress', 'completed', 'cancelled'] as const;
export const PLAYER_ROLES = [
  'igl',
  'assaulter',
  'entry',
  'support',
  'sniper',
  'flex',
  'substitute',
  'coach',
  'other',
] as const;
export const MEMBERSHIP_TYPES = ['roster', 'substitute', 'stand_in'] as const;

export const tournamentStatusSchema = z.enum(TOURNAMENT_STATUSES);
export const matchStatusSchema = z.enum(MATCH_STATUSES);
export const playerRoleSchema = z.enum(PLAYER_ROLES);
export const membershipTypeSchema = z.enum(MEMBERSHIP_TYPES);

export const mapEntitySchema = z.object({
  id: z.enum(MAP_IDS),
  slug: z.enum(MAP_IDS),
  displayName: nonEmptyTextSchema,
  sortOrder: z.number().int().positive(),
  isCustom: z.boolean(),
});

export const createTournamentInputSchema = z
  .object({
    id: entityIdSchema.optional(),
    name: nonEmptyTextSchema,
    organizer: optionalTextSchema(160).optional(),
    region: optionalTextSchema(80).optional(),
    format: optionalTextSchema(120).optional(),
    startDate: isoDateSchema.nullable().optional(),
    endDate: isoDateSchema.nullable().optional(),
    status: tournamentStatusSchema.default('upcoming'),
    description: optionalTextSchema(2000).optional(),
  })
  .refine(
    (data) => !data.startDate || !data.endDate || data.endDate >= data.startDate,
    {
      message: 'endDate cannot be earlier than startDate.',
      path: ['endDate'],
    },
  );

export const createTeamInputSchema = z.object({
  id: entityIdSchema.optional(),
  name: nonEmptyTextSchema,
  shortName: optionalTextSchema(24).optional(),
  region: optionalTextSchema(80).optional(),
  logoPath: localAssetPathSchema.optional(),
  description: optionalTextSchema(2000).optional(),
  isActive: z.boolean().default(true),
});

export const createPlayerInputSchema = z.object({
  id: entityIdSchema.optional(),
  ign: nonEmptyTextSchema,
  realName: optionalTextSchema(160).optional(),
  region: optionalTextSchema(80).optional(),
  role: playerRoleSchema.nullable().optional(),
});

export const createTeamMembershipInputSchema = z
  .object({
    id: entityIdSchema.optional(),
    teamId: entityIdSchema,
    playerId: entityIdSchema,
    role: playerRoleSchema.nullable().optional(),
    membershipType: membershipTypeSchema.default('roster'),
    joinedAt: isoDateSchema,
    leftAt: isoDateSchema.nullable().optional(),
    ignSnapshot: nonEmptyTextSchema.optional(),
  })
  .refine(
    (data) => !data.leftAt || data.leftAt >= data.joinedAt,
    {
      message: 'leftAt cannot be earlier than joinedAt.',
      path: ['leftAt'],
    },
  );

export const createMatchInputSchema = z.object({
  id: entityIdSchema.optional(),
  tournamentId: entityIdSchema,
  matchNumber: z.number().int().positive(),
  mapId: z.enum(MAP_IDS),
  matchDate: isoDateSchema,
  scheduledTime: optionalTextSchema(32).optional(),
  status: matchStatusSchema.default('planned'),
  notes: optionalTextSchema(4000).optional(),
});

export const createMatchParticipantInputSchema = z.object({
  id: entityIdSchema.optional(),
  matchId: entityIdSchema,
  teamId: entityIdSchema,
  teamNameSnapshot: nonEmptyTextSchema.optional(),
  teamShortNameSnapshot: optionalTextSchema(24).optional(),
});

export const upsertMatchResultInputSchema = z
  .object({
    id: entityIdSchema.optional(),
    matchId: entityIdSchema,
    teamId: entityIdSchema,
    placement: z.number().int().min(1).nullable(),
    kills: z.number().int().min(0).nullable(),
    placementPoints: z.number().min(0).nullable(),
    killPoints: z.number().min(0).nullable(),
    bonusPoints: z.number().min(0).nullable(),
    totalPoints: z.number().min(0).nullable(),
  })
  .refine(
    (data) => {
      if (
        data.placementPoints === null ||
        data.killPoints === null ||
        data.bonusPoints === null ||
        data.totalPoints === null
      ) {
        return true;
      }
      const expected = data.placementPoints + data.killPoints + data.bonusPoints;
      return Math.abs(data.totalPoints - expected) < 0.0001;
    },
    {
      message: 'totalPoints must equal placementPoints + killPoints + bonusPoints when all values are provided.',
      path: ['totalPoints'],
    },
  );

export type TournamentStatusValue = z.infer<typeof tournamentStatusSchema>;
export type MatchStatusValue = z.infer<typeof matchStatusSchema>;
export type PlayerRoleValue = z.infer<typeof playerRoleSchema>;
export type MembershipTypeValue = z.infer<typeof membershipTypeSchema>;
export type MapEntity = z.infer<typeof mapEntitySchema>;
export type CreateTournamentInput = z.infer<typeof createTournamentInputSchema>;
export type CreateTeamInput = z.infer<typeof createTeamInputSchema>;
export type CreatePlayerInput = z.infer<typeof createPlayerInputSchema>;
export type CreateTeamMembershipInput = z.infer<typeof createTeamMembershipInputSchema>;
export type CreateMatchInput = z.infer<typeof createMatchInputSchema>;
export type CreateMatchParticipantInput = z.infer<typeof createMatchParticipantInputSchema>;
export type UpsertMatchResultInput = z.infer<typeof upsertMatchResultInputSchema>;
