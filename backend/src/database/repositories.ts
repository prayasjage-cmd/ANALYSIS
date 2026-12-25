import { randomUUID } from 'node:crypto';
import {
  createMatchInputSchema,
  createMatchParticipantInputSchema,
  createPlayerInputSchema,
  createTeamInputSchema,
  createTeamMembershipInputSchema,
  createTournamentInputSchema,
  tournamentListQuerySchema,
  updateTournamentInputSchema,
  updateTournamentStatusInputSchema,
  upsertMatchResultInputSchema,
  type CreateMatchInput,
  type CreateMatchParticipantInput,
  type CreatePlayerInput,
  type CreateTeamInput,
  type CreateTeamMembershipInput,
  type CreateTournamentInput,
  type MatchStatusValue,
  type MembershipTypeValue,
  type PlayerRoleValue,
  type TournamentListQuery,
  type TournamentListResponse,
  type TournamentSortBy,
  type TournamentStatusValue,
  type TournamentSummary,
  type UpdateTournamentInput,
  type UpsertMatchResultInput,
} from '@bgmi/shared';
import type { DatabaseConnection, SqlParameter } from './types.js';

export interface MapRow {
  readonly id: string;
  readonly slug: string;
  readonly displayName: string;
  readonly sortOrder: number;
  readonly isCustom: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface TournamentRow {
  readonly id: string;
  readonly name: string;
  readonly organizer: string | null;
  readonly region: string | null;
  readonly format: string | null;
  readonly startDate: string | null;
  readonly endDate: string | null;
  readonly status: TournamentStatusValue;
  readonly description: string | null;
  readonly archivedAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface TeamRow {
  readonly id: string;
  readonly name: string;
  readonly shortName: string | null;
  readonly region: string | null;
  readonly logoPath: string | null;
  readonly description: string | null;
  readonly isActive: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface PlayerRow {
  readonly id: string;
  readonly ign: string;
  readonly realName: string | null;
  readonly region: string | null;
  readonly role: PlayerRoleValue | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface TeamMembershipRow {
  readonly id: string;
  readonly teamId: string;
  readonly playerId: string;
  readonly role: PlayerRoleValue | null;
  readonly membershipType: MembershipTypeValue;
  readonly joinedAt: string;
  readonly leftAt: string | null;
  readonly ignSnapshot: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface MatchRow {
  readonly id: string;
  readonly tournamentId: string;
  readonly matchNumber: number;
  readonly mapId: string;
  readonly matchDate: string;
  readonly scheduledTime: string | null;
  readonly status: MatchStatusValue;
  readonly notes: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface MatchParticipantRow {
  readonly id: string;
  readonly matchId: string;
  readonly teamId: string;
  readonly teamNameSnapshot: string;
  readonly teamShortNameSnapshot: string | null;
  readonly createdAt: string;
}

export interface MatchResultRow {
  readonly id: string;
  readonly matchId: string;
  readonly teamId: string;
  readonly placement: number | null;
  readonly kills: number | null;
  readonly placementPoints: number | null;
  readonly killPoints: number | null;
  readonly bonusPoints: number | null;
  readonly totalPoints: number | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

interface RawMapRow {
  id: string;
  slug: string;
  display_name: string;
  sort_order: number;
  is_custom: number;
  created_at: string;
  updated_at: string;
}

interface RawTeamRow {
  id: string;
  name: string;
  short_name: string | null;
  region: string | null;
  logo_path: string | null;
  description: string | null;
  is_active: number;
  created_at: string;
  updated_at: string;
}

function mapRawMap(row: RawMapRow): MapRow {
  return {
    id: row.id,
    slug: row.slug,
    displayName: row.display_name,
    sortOrder: row.sort_order,
    isCustom: row.is_custom === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapRawTeam(row: RawTeamRow): TeamRow {
  return {
    id: row.id,
    name: row.name,
    shortName: row.short_name,
    region: row.region,
    logoPath: row.logo_path,
    description: row.description,
    isActive: row.is_active === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class MapRepository {
  constructor(private readonly conn: DatabaseConnection) {}

  public listAll(): MapRow[] {
    return this.conn
      .all<RawMapRow>('SELECT * FROM maps ORDER BY sort_order ASC')
      .map(mapRawMap);
  }

  public findById(id: string): MapRow | undefined {
    const row = this.conn.get<RawMapRow>('SELECT * FROM maps WHERE id = ?', [id]);
    return row ? mapRawMap(row) : undefined;
  }
}

const TOURNAMENT_SORT_COLUMNS: Record<TournamentSortBy, string> = {
  name: 'name COLLATE NOCASE',
  startDate: 'start_date',
  endDate: 'end_date',
  status: 'status',
  createdAt: 'created_at',
};

const TOURNAMENT_SELECT = `
  id, name, organizer, region, format,
  start_date AS startDate, end_date AS endDate,
  status, description, archived_at AS archivedAt,
  created_at AS createdAt, updated_at AS updatedAt
`;

export class TournamentRepository {
  constructor(private readonly conn: DatabaseConnection) {}

  public create(input: CreateTournamentInput): TournamentRow {
    const data = createTournamentInputSchema.parse(input);
    const id = data.id ?? randomUUID();
    const now = new Date().toISOString();

    this.conn.run(
      `INSERT INTO tournaments (
        id, name, organizer, region, format, start_date, end_date, status, description, archived_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
      [
        id,
        data.name,
        data.organizer ?? null,
        data.region ?? null,
        data.format ?? null,
        data.startDate ?? null,
        data.endDate ?? null,
        data.status,
        data.description ?? null,
        now,
        now,
      ],
    );

    return this.findById(id)!;
  }

  public findById(id: string): TournamentRow | undefined {
    return this.conn.get<TournamentRow>(
      `SELECT ${TOURNAMENT_SELECT} FROM tournaments WHERE id = ?`,
      [id],
    );
  }

  public list(): TournamentRow[] {
    return this.conn.all<TournamentRow>(
      `SELECT ${TOURNAMENT_SELECT}
       FROM tournaments
       ORDER BY start_date DESC, created_at DESC`,
    );
  }

  public listFiltered(rawQuery: Partial<TournamentListQuery> = {}): TournamentListResponse {
    const query = tournamentListQuerySchema.parse({
      ...rawQuery,
      includeArchived:
        rawQuery.includeArchived === undefined
          ? undefined
          : rawQuery.includeArchived
            ? 'true'
            : 'false',
    });

    const clauses: string[] = [];
    const params: SqlParameter[] = [];

    if (!query.includeArchived) {
      clauses.push('archived_at IS NULL');
    }

    if (query.search && query.search.trim().length > 0) {
      const pattern = `%${query.search.trim()}%`;
      clauses.push('(name LIKE ? COLLATE NOCASE OR organizer LIKE ? COLLATE NOCASE)');
      params.push(pattern, pattern);
    }

    if (query.status) {
      clauses.push('status = ?');
      params.push(query.status);
    }

    if (query.region) {
      clauses.push('region = ?');
      params.push(query.region);
    }

    if (query.startDate) {
      clauses.push('(end_date >= ? OR (end_date IS NULL AND start_date >= ?))');
      params.push(query.startDate, query.startDate);
    }

    if (query.endDate) {
      clauses.push('(start_date <= ? OR (start_date IS NULL AND end_date <= ?))');
      params.push(query.endDate, query.endDate);
    }

    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const countRow = this.conn.get<{ total: number }>(
      `SELECT COUNT(*) AS total FROM tournaments ${whereSql}`,
      params,
    );
    const total = countRow?.total ?? 0;
    const totalPages = total === 0 ? 0 : Math.ceil(total / query.limit);
    const offset = (query.page - 1) * query.limit;

    const orderColumn = TOURNAMENT_SORT_COLUMNS[query.sortBy];
    const orderDirection = query.sortOrder === 'asc' ? 'ASC' : 'DESC';

    const items = this.conn.all<TournamentRow>(
      `SELECT ${TOURNAMENT_SELECT}
       FROM tournaments
       ${whereSql}
       ORDER BY (${orderColumn} IS NULL) ASC, ${orderColumn} ${orderDirection}, created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, query.limit, offset],
    );

    const summaryRow = this.conn.get<TournamentSummary>(
      `SELECT
        SUM(CASE WHEN archived_at IS NULL THEN 1 ELSE 0 END) AS total,
        SUM(CASE WHEN archived_at IS NULL AND status = 'active' THEN 1 ELSE 0 END) AS active,
        SUM(CASE WHEN archived_at IS NULL AND status = 'upcoming' THEN 1 ELSE 0 END) AS upcoming,
        SUM(CASE WHEN archived_at IS NULL AND status = 'completed' THEN 1 ELSE 0 END) AS completed,
        SUM(CASE WHEN archived_at IS NULL AND status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled,
        SUM(CASE WHEN archived_at IS NOT NULL THEN 1 ELSE 0 END) AS archived
      FROM tournaments`,
    );

    const regionRows = this.conn.all<{ region: string }>(
      `SELECT DISTINCT region
       FROM tournaments
       WHERE region IS NOT NULL
         ${query.includeArchived ? '' : 'AND archived_at IS NULL'}
       ORDER BY region ASC`,
    );

    return {
      items,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages,
      },
      summary: {
        total: summaryRow?.total ?? 0,
        active: summaryRow?.active ?? 0,
        upcoming: summaryRow?.upcoming ?? 0,
        completed: summaryRow?.completed ?? 0,
        cancelled: summaryRow?.cancelled ?? 0,
        archived: summaryRow?.archived ?? 0,
      },
      regions: regionRows.map((row) => row.region),
    };
  }

  public update(id: string, input: UpdateTournamentInput): TournamentRow | undefined {
    const existing = this.findById(id);
    if (!existing) return undefined;

    const data = updateTournamentInputSchema.parse(input);
    const now = new Date().toISOString();

    this.conn.run(
      `UPDATE tournaments
       SET
         name = ?,
         organizer = ?,
         region = ?,
         format = ?,
         start_date = ?,
         end_date = ?,
         status = ?,
         description = ?,
         updated_at = ?
       WHERE id = ?`,
      [
        data.name,
        data.organizer,
        data.region,
        data.format,
        data.startDate,
        data.endDate,
        data.status,
        data.description,
        now,
        id,
      ],
    );

    return this.findById(id);
  }

  public updateStatus(id: string, rawStatus: TournamentStatusValue): TournamentRow | undefined {
    const existing = this.findById(id);
    if (!existing) return undefined;

    const { status } = updateTournamentStatusInputSchema.parse({ status: rawStatus });
    const now = new Date().toISOString();

    this.conn.run('UPDATE tournaments SET status = ?, updated_at = ? WHERE id = ?', [
      status,
      now,
      id,
    ]);

    return this.findById(id);
  }

  public archive(id: string): TournamentRow | undefined {
    const existing = this.findById(id);
    if (!existing) return undefined;

    if (existing.archivedAt !== null) {
      return existing;
    }

    const now = new Date().toISOString();
    this.conn.run(
      'UPDATE tournaments SET archived_at = COALESCE(archived_at, ?), updated_at = ? WHERE id = ?',
      [now, now, id],
    );

    return this.findById(id);
  }

  public deleteById(id: string): boolean {
    return this.conn.run('DELETE FROM tournaments WHERE id = ?', [id]).changes > 0;
  }
}

export class TeamRepository {
  constructor(private readonly conn: DatabaseConnection) {}

  public create(input: CreateTeamInput): TeamRow {
    const data = createTeamInputSchema.parse(input);
    const id = data.id ?? randomUUID();
    const now = new Date().toISOString();

    this.conn.run(
      `INSERT INTO teams (
        id, name, short_name, region, logo_path, description, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        data.name,
        data.shortName ?? null,
        data.region ?? null,
        data.logoPath ?? null,
        data.description ?? null,
        data.isActive ? 1 : 0,
        now,
        now,
      ],
    );

    return this.findById(id)!;
  }

  public updateProfile(
    id: string,
    patch: { readonly name?: string; readonly shortName?: string | null; readonly isActive?: boolean },
  ): TeamRow | undefined {
    const existing = this.findById(id);
    if (!existing) return undefined;
    const now = new Date().toISOString();

    this.conn.run(
      `UPDATE teams
       SET name = ?, short_name = ?, is_active = ?, updated_at = ?
       WHERE id = ?`,
      [
        patch.name ?? existing.name,
        patch.shortName !== undefined ? patch.shortName : existing.shortName,
        patch.isActive !== undefined ? (patch.isActive ? 1 : 0) : existing.isActive ? 1 : 0,
        now,
        id,
      ],
    );

    return this.findById(id);
  }

  public findById(id: string): TeamRow | undefined {
    const row = this.conn.get<RawTeamRow>('SELECT * FROM teams WHERE id = ?', [id]);
    return row ? mapRawTeam(row) : undefined;
  }

  public deleteById(id: string): boolean {
    return this.conn.run('DELETE FROM teams WHERE id = ?', [id]).changes > 0;
  }
}

export class PlayerRepository {
  constructor(private readonly conn: DatabaseConnection) {}

  public create(input: CreatePlayerInput): PlayerRow {
    const data = createPlayerInputSchema.parse(input);
    const id = data.id ?? randomUUID();
    const now = new Date().toISOString();

    this.conn.run(
      `INSERT INTO players (id, ign, real_name, region, role, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, data.ign, data.realName ?? null, data.region ?? null, data.role ?? null, now, now],
    );

    return this.findById(id)!;
  }

  public updateIgn(id: string, ign: string): PlayerRow | undefined {
    const now = new Date().toISOString();
    const res = this.conn.run('UPDATE players SET ign = ?, updated_at = ? WHERE id = ?', [
      ign,
      now,
      id,
    ]);
    return res.changes > 0 ? this.findById(id) : undefined;
  }

  public findById(id: string): PlayerRow | undefined {
    return this.conn.get<PlayerRow>(
      `SELECT
        id, ign, real_name AS realName, region, role,
        created_at AS createdAt, updated_at AS updatedAt
      FROM players WHERE id = ?`,
      [id],
    );
  }

  public deleteById(id: string): boolean {
    return this.conn.run('DELETE FROM players WHERE id = ?', [id]).changes > 0;
  }
}

export class TeamMembershipRepository {
  constructor(private readonly conn: DatabaseConnection) {}

  public create(input: CreateTeamMembershipInput): TeamMembershipRow {
    const data = createTeamMembershipInputSchema.parse(input);
    const id = data.id ?? randomUUID();
    const now = new Date().toISOString();

    let ignSnapshot = data.ignSnapshot;
    if (!ignSnapshot) {
      const player = this.conn.get<{ ign: string }>('SELECT ign FROM players WHERE id = ?', [
        data.playerId,
      ]);
      if (!player) {
        throw new Error(`Player not found: ${data.playerId}`);
      }
      ignSnapshot = player.ign;
    }

    this.conn.run(
      `INSERT INTO team_memberships (
        id, team_id, player_id, role, membership_type, joined_at, left_at, ign_snapshot, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        data.teamId,
        data.playerId,
        data.role ?? null,
        data.membershipType,
        data.joinedAt,
        data.leftAt ?? null,
        ignSnapshot,
        now,
        now,
      ],
    );

    return this.findById(id)!;
  }

  public closeMembership(id: string, leftAt: string): TeamMembershipRow | undefined {
    const now = new Date().toISOString();
    const res = this.conn.run(
      'UPDATE team_memberships SET left_at = ?, updated_at = ? WHERE id = ?',
      [leftAt, now, id],
    );
    return res.changes > 0 ? this.findById(id) : undefined;
  }

  public findById(id: string): TeamMembershipRow | undefined {
    return this.conn.get<TeamMembershipRow>(
      `SELECT
        id, team_id AS teamId, player_id AS playerId, role,
        membership_type AS membershipType, joined_at AS joinedAt, left_at AS leftAt,
        ign_snapshot AS ignSnapshot, created_at AS createdAt, updated_at AS updatedAt
      FROM team_memberships WHERE id = ?`,
      [id],
    );
  }

  public listByPlayer(playerId: string): TeamMembershipRow[] {
    return this.conn.all<TeamMembershipRow>(
      `SELECT
        id, team_id AS teamId, player_id AS playerId, role,
        membership_type AS membershipType, joined_at AS joinedAt, left_at AS leftAt,
        ign_snapshot AS ignSnapshot, created_at AS createdAt, updated_at AS updatedAt
      FROM team_memberships
      WHERE player_id = ?
      ORDER BY joined_at ASC`,
      [playerId],
    );
  }
}

export class MatchRepository {
  constructor(private readonly conn: DatabaseConnection) {}

  public create(input: CreateMatchInput): MatchRow {
    const data = createMatchInputSchema.parse(input);
    const id = data.id ?? randomUUID();
    const now = new Date().toISOString();

    this.conn.run(
      `INSERT INTO matches (
        id, tournament_id, match_number, map_id, match_date, scheduled_time, status, notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        data.tournamentId,
        data.matchNumber,
        data.mapId,
        data.matchDate,
        data.scheduledTime ?? null,
        data.status,
        data.notes ?? null,
        now,
        now,
      ],
    );

    return this.findById(id)!;
  }

  /**
   * Atomically creates a match and registers its initial participants.
   * If any participant insert fails, the match row is rolled back cleanly.
   */
  public createWithParticipants(
    matchInput: CreateMatchInput,
    teamIds: readonly string[],
  ): { readonly match: MatchRow; readonly participants: readonly MatchParticipantRow[] } {
    const participantRepo = new MatchParticipantRepository(this.conn);
    return this.conn.transaction(() => {
      const match = this.create(matchInput);
      const participants = teamIds.map((teamId) =>
        participantRepo.add({ matchId: match.id, teamId }),
      );
      return { match, participants };
    });
  }

  public findById(id: string): MatchRow | undefined {
    return this.conn.get<MatchRow>(
      `SELECT
        id, tournament_id AS tournamentId, match_number AS matchNumber,
        map_id AS mapId, match_date AS matchDate, scheduled_time AS scheduledTime,
        status, notes, created_at AS createdAt, updated_at AS updatedAt
      FROM matches WHERE id = ?`,
      [id],
    );
  }
}

export class MatchParticipantRepository {
  constructor(private readonly conn: DatabaseConnection) {}

  public add(input: CreateMatchParticipantInput): MatchParticipantRow {
    const data = createMatchParticipantInputSchema.parse(input);
    const id = data.id ?? randomUUID();
    const now = new Date().toISOString();

    let nameSnapshot = data.teamNameSnapshot;
    let shortSnapshot = data.teamShortNameSnapshot;

    if (nameSnapshot === undefined || shortSnapshot === undefined) {
      const team = this.conn.get<{ name: string; short_name: string | null }>(
        'SELECT name, short_name FROM teams WHERE id = ?',
        [data.teamId],
      );
      if (!team) {
        throw new Error(`Team not found: ${data.teamId}`);
      }
      nameSnapshot = nameSnapshot ?? team.name;
      shortSnapshot = shortSnapshot !== undefined ? shortSnapshot : team.short_name;
    }

    this.conn.run(
      `INSERT INTO match_participants (
        id, match_id, team_id, team_name_snapshot, team_short_name_snapshot, created_at
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [id, data.matchId, data.teamId, nameSnapshot, shortSnapshot ?? null, now],
    );

    return this.conn.get<MatchParticipantRow>(
      `SELECT
        id, match_id AS matchId, team_id AS teamId,
        team_name_snapshot AS teamNameSnapshot,
        team_short_name_snapshot AS teamShortNameSnapshot,
        created_at AS createdAt
      FROM match_participants WHERE id = ?`,
      [id],
    )!;
  }

  public listByMatch(matchId: string): MatchParticipantRow[] {
    return this.conn.all<MatchParticipantRow>(
      `SELECT
        id, match_id AS matchId, team_id AS teamId,
        team_name_snapshot AS teamNameSnapshot,
        team_short_name_snapshot AS teamShortNameSnapshot,
        created_at AS createdAt
      FROM match_participants
      WHERE match_id = ?
      ORDER BY created_at ASC`,
      [matchId],
    );
  }
}

export class MatchResultRepository {
  constructor(private readonly conn: DatabaseConnection) {}

  public upsert(input: UpsertMatchResultInput): MatchResultRow {
    const data = upsertMatchResultInputSchema.parse(input);
    const id = data.id ?? randomUUID();
    const now = new Date().toISOString();

    this.conn.run(
      `INSERT INTO match_results (
        id, match_id, team_id, placement, kills,
        placement_points, kill_points, bonus_points, total_points,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (match_id, team_id) DO UPDATE SET
        placement = excluded.placement,
        kills = excluded.kills,
        placement_points = excluded.placement_points,
        kill_points = excluded.kill_points,
        bonus_points = excluded.bonus_points,
        total_points = excluded.total_points,
        updated_at = excluded.updated_at`,
      [
        id,
        data.matchId,
        data.teamId,
        data.placement,
        data.kills,
        data.placementPoints,
        data.killPoints,
        data.bonusPoints,
        data.totalPoints,
        now,
        now,
      ],
    );

    return this.findByMatchAndTeam(data.matchId, data.teamId)!;
  }

  public findByMatchAndTeam(matchId: string, teamId: string): MatchResultRow | undefined {
    return this.conn.get<MatchResultRow>(
      `SELECT
        id, match_id AS matchId, team_id AS teamId,
        placement, kills,
        placement_points AS placementPoints,
        kill_points AS killPoints,
        bonus_points AS bonusPoints,
        total_points AS totalPoints,
        created_at AS createdAt, updated_at AS updatedAt
      FROM match_results
      WHERE match_id = ? AND team_id = ?`,
      [matchId, teamId],
    );
  }
}

export interface Repositories {
  readonly maps: MapRepository;
  readonly tournaments: TournamentRepository;
  readonly teams: TeamRepository;
  readonly players: PlayerRepository;
  readonly memberships: TeamMembershipRepository;
  readonly matches: MatchRepository;
  readonly participants: MatchParticipantRepository;
  readonly results: MatchResultRepository;
}

export function createRepositories(conn: DatabaseConnection): Repositories {
  return {
    maps: new MapRepository(conn),
    tournaments: new TournamentRepository(conn),
    teams: new TeamRepository(conn),
    players: new PlayerRepository(conn),
    memberships: new TeamMembershipRepository(conn),
    matches: new MatchRepository(conn),
    participants: new MatchParticipantRepository(conn),
    results: new MatchResultRepository(conn),
  };
}
