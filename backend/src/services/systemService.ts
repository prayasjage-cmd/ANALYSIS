import {
  API_VERSION,
  MAP_CATALOG,
  type HealthResponse,
  type MapCatalogResponse,
  type ServerEnv,
  type SystemInfoResponse,
} from '@bgmi/shared';
import type { DatabaseProvider } from '../database/types.js';
import type { TournamentRepository } from '../database/repositories.js';

export interface SystemServiceDeps {
  readonly config: ServerEnv;
  readonly database: DatabaseProvider;
  readonly tournaments?: TournamentRepository;
}

export function getHealthResponse(config: ServerEnv): HealthResponse {
  return {
    status: 'ok',
    appName: config.APP_NAME,
    environment: config.NODE_ENV,
    timestamp: new Date().toISOString(),
  };
}

export function getSystemInfoResponse({ config, database }: SystemServiceDeps): SystemInfoResponse {
  return {
    appName: config.APP_NAME,
    apiVersion: API_VERSION,
    nodeVersion: process.version,
    localFirstMode: true,
    database: database.getStatus(),
  };
}

export function getMapCatalogResponse(): MapCatalogResponse {
  return {
    maps: [...MAP_CATALOG],
    total: MAP_CATALOG.length,
  };
}
