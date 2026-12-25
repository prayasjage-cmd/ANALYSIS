import { useCallback, useEffect, useState } from 'react';
import type { RouteId } from '../types/app';

export interface RouteMeta {
  readonly id: RouteId;
  readonly path: string;
  readonly label: string;
  readonly topbarTitle: string;
  readonly datasetLabel: string;
}

export const APP_ROUTES: readonly RouteMeta[] = [
  {
    id: 'dashboard',
    path: '/',
    label: 'Dashboard',
    topbarTitle: 'Dashboard',
    datasetLabel: 'Illustrative Sample Dataset',
  },
  {
    id: 'tournaments',
    path: '/tournaments',
    label: 'Tournaments',
    topbarTitle: 'Tournaments',
    datasetLabel: 'SQLite Local Data',
  },
  {
    id: 'teams',
    path: '/teams',
    label: 'Teams',
    topbarTitle: 'Teams',
    datasetLabel: 'Illustrative Sample Dataset',
  },
  {
    id: 'match-analysis',
    path: '/match-analysis',
    label: 'Match Analysis',
    topbarTitle: 'Match Analysis',
    datasetLabel: 'Illustrative Sample Dataset',
  },
  {
    id: 'tactical-map',
    path: '/tactical-map',
    label: 'Tactical Map',
    topbarTitle: 'Tactical Map',
    datasetLabel: 'Illustrative Sample Dataset',
  },
  {
    id: 'player-analysis',
    path: '/player-analysis',
    label: 'Player Analysis',
    topbarTitle: 'Player Analysis',
    datasetLabel: 'Illustrative Sample Dataset',
  },
  {
    id: 'reports',
    path: '/reports',
    label: 'Reports',
    topbarTitle: 'Reports',
    datasetLabel: 'Illustrative Sample Dataset',
  },
  {
    id: 'settings',
    path: '/settings',
    label: 'Settings',
    topbarTitle: 'Settings',
    datasetLabel: 'Local-First Workspace',
  },
] as const;

export function resolveRouteFromPath(pathname: string): RouteMeta {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  if (normalized.startsWith('/tournaments/')) {
    return APP_ROUTES.find((route) => route.id === 'tournaments') ?? APP_ROUTES[0]!;
  }
  return APP_ROUTES.find((route) => route.path === normalized) ?? APP_ROUTES[0]!;
}

export function extractTournamentId(pathname: string): string | null {
  const match = /^\/tournaments\/([^/]+)\/?$/.exec(pathname);
  return match && match[1] ? decodeURIComponent(match[1]) : null;
}

export function useAppRouter() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname);
  const [search, setSearch] = useState<string>(() => window.location.search);

  useEffect(() => {
    const handlePopState = () => {
      setPathname(window.location.pathname);
      setSearch(window.location.search);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((target: RouteId | string) => {
    const byId = APP_ROUTES.find((item) => item.id === target);
    const nextUrl = byId ? byId.path : target.startsWith('/') ? target : `/${target}`;
    const [nextPathname = '/', rawQuery = ''] = nextUrl.split('?');
    const queryString = rawQuery ? `?${rawQuery}` : '';

    if (window.location.pathname !== nextPathname || window.location.search !== queryString) {
      window.history.pushState({}, '', `${nextPathname}${queryString}`);
    }
    setPathname(nextPathname);
    setSearch(queryString);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const route = resolveRouteFromPath(pathname);
  const tournamentId = extractTournamentId(pathname);

  return { route, search, tournamentId, navigate };
}
