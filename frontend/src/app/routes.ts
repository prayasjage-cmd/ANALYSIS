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
    datasetLabel: 'Illustrative Sample Dataset',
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
  return (
    APP_ROUTES.find((route) => route.path === normalized) ?? APP_ROUTES[0]!
  );
}

export function useAppRouter() {
  const [route, setRoute] = useState<RouteMeta>(() =>
    resolveRouteFromPath(window.location.pathname),
  );
  const [search, setSearch] = useState<string>(() => window.location.search);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(resolveRouteFromPath(window.location.pathname));
      setSearch(window.location.search);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((target: RouteId | string) => {
    const byId = APP_ROUTES.find((item) => item.id === target);
    const nextUrl = byId ? byId.path : target.startsWith('/') ? target : `/${target}`;
    const [pathname = '/', rawQuery = ''] = nextUrl.split('?');
    const queryString = rawQuery ? `?${rawQuery}` : '';

    if (window.location.pathname !== pathname || window.location.search !== queryString) {
      window.history.pushState({}, '', `${pathname}${queryString}`);
    }
    setRoute(resolveRouteFromPath(pathname));
    setSearch(queryString);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  return { route, search, navigate };
}
