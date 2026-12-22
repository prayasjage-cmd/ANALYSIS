import { useCallback, useEffect, useState } from 'react';
import { apiClient, type ApiClientOptions, createApiClient } from '../lib/apiClient';
import type { BackendConnectionState } from '../types/status';

export function useBackendHealth(clientOptions?: ApiClientOptions) {
  const [state, setState] = useState<BackendConnectionState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const client = clientOptions ? createApiClient(clientOptions) : apiClient;

    client
      .getHealth(controller.signal)
      .then((health) => {
        if (!controller.signal.aborted) {
          setState({ status: 'connected', health });
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        const message =
          error instanceof Error ? error.message : 'Unable to connect to the local backend.';
        setState({ status: 'error', message });
      });

    return () => {
      controller.abort();
    };
  }, [attempt, clientOptions]);

  return { state, retry };
}
