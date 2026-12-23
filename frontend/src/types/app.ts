import type { MapId } from '@bgmi/shared';

export type RouteId =
  | 'dashboard'
  | 'tournaments'
  | 'teams'
  | 'match-analysis'
  | 'tactical-map'
  | 'player-analysis'
  | 'reports'
  | 'settings';

export type TournamentStatus = 'Active' | 'Upcoming' | 'Completed';
export type TeamTier = 'Tier-1' | 'Tier-2' | 'Scrims';
export type PlayerRole = 'IGL' | 'Assaulter' | 'Support' | 'Sniper';

export interface DemoTournament {
  readonly id: string;
  readonly name: string;
  readonly subtitle: string;
  readonly season: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly status: TournamentStatus;
  readonly teams: number;
  readonly matches: number;
}

export interface DemoTeam {
  readonly id: string;
  readonly name: string;
  readonly tag: string;
  readonly initials: string;
  readonly badgeBg: string;
  readonly badgeColor: string;
  readonly tier: TeamTier;
  readonly primaryTournament: string;
  readonly extraTournaments: number;
  readonly matches: number;
  readonly avgPlacement: number;
  readonly totalKills: number;
  readonly totalPoints: number;
  readonly trendPct: number;
  readonly trendSeries: readonly number[];
}

export interface DemoMatchRow {
  readonly matchId: string;
  readonly tournament: string;
  readonly mapId: MapId;
  readonly teamName: string;
  readonly teamTag: string;
  readonly matchDate: string;
  readonly placement: number;
  readonly kills: number;
  readonly placePts: number;
  readonly totalPts: number;
}

export interface DemoPlayerMatchLog {
  readonly matchId: string;
  readonly mapId: MapId;
  readonly kills: number;
  readonly damage: number;
  readonly placement: number;
}

export interface DemoPlayer {
  readonly id: string;
  readonly handle: string;
  readonly initials: string;
  readonly teamTag: string;
  readonly teamName: string;
  readonly role: PlayerRole;
  readonly matches: number;
  readonly kills: number;
  readonly avgKills: number;
  readonly avgDamage: number;
  readonly trendPct: number;
  readonly trendSeries: readonly number[];
  readonly matchLog: readonly DemoPlayerMatchLog[];
}

export interface DemoMapMarker {
  readonly id: string;
  readonly type: 'Drop' | 'Location' | 'Fight' | 'Death';
  readonly label: string;
  readonly x: number;
  readonly y: number;
}
