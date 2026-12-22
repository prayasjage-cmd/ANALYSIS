import type { HealthResponse } from '@bgmi/shared';

export type BackendConnectionState =
  | { readonly status: 'loading' }
  | { readonly status: 'connected'; readonly health: HealthResponse }
  | { readonly status: 'error'; readonly message: string };
