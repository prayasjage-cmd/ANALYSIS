import { useCallback, useEffect, useState } from 'react';
import type {
  HealthResponse,
  MapCatalogResponse,
  SystemInfoResponse,
} from '@bgmi/shared';
import { apiClient, createApiClient, type ApiClientOptions } from '../lib/apiClient';

export interface SystemRuntimeState {
  readonly status: 'loading' | 'connected' | 'error';
  readonly health: HealthResponse | null;
  readonly systemInfo: SystemInfoResponse | null;
  readonly mapCatalog: MapCatalogResponse | null;
  readonly errorMessage: string | null;
}

export function useSystemStatus(clientOptions?: ApiClientOptions) {
  const [state, setState] = useState<SystemRuntimeState>({
    status: 'loading',
    health: null,
    systemInfo: null,
    mapCatalog: null,
    errorMessage: null,
  });
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => {
    setState((prev) => ({ ...prev, status: 'loading', errorMessage: null }));
    setAttempt((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const client = clientOptions ? createApiClient(clientOptions) : apiClient;

    Promise.all([
      client.getHealth(controller.signal),
      client.getSystemInfo(controller.signal),
      client.getMapCatalog(controller.signal),
    ])
      .then(([health, systemInfo, mapCatalog]) => {
        if (!controller.signal.aborted) {
          setState({
            status: 'connected',
            health,
            systemInfo,
            mapCatalog,
            errorMessage: null,
          });
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message =
          error instanceof Error ? error.message : 'Unable to reach the local backend API.';
        setState({
          status: 'error',
          health: null,
          systemInfo: null,
          mapCatalog: null,
          errorMessage: message,
        });
      });

    return () => {
      controller.abort();
    };
  }, [attempt, clientOptions]);

  return { state, retry };
}
