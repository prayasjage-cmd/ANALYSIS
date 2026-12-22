import {
  apiErrorResponseSchema,
  healthResponseSchema,
  mapCatalogResponseSchema,
  systemInfoResponseSchema,
  type HealthResponse,
  type MapCatalogResponse,
  type SystemInfoResponse,
} from '@bgmi/shared';
import type { z } from 'zod';

export class ApiClientError extends Error {
  public readonly statusCode: number | null;
  public readonly code: string;

  constructor(message: string, code: string, statusCode: number | null = null) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export interface ApiClientOptions {
  readonly baseUrl?: string;
  readonly fetchImpl?: typeof fetch;
}

export function getDefaultApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL;
  if (configured && configured.trim().length > 0) {
    return configured.trim().replace(/\/+$/, '');
  }
  return '/api';
}

export function createApiClient(options: ApiClientOptions = {}) {
  const baseUrl = (options.baseUrl ?? getDefaultApiBaseUrl()).replace(/\/+$/, '');
  const fetchFn = options.fetchImpl ?? fetch;

  async function request<TSchema extends z.ZodType>(
    path: string,
    schema: TSchema,
    init?: RequestInit,
  ): Promise<z.infer<TSchema>> {
    const url = `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;

    let response: Response;
    try {
      response = await fetchFn(url, {
        ...init,
        headers: {
          Accept: 'application/json',
          ...init?.headers,
        },
      });
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Network request failed.';
      throw new ApiClientError(
        `Unable to reach the local backend API (${detail}).`,
        'NETWORK_ERROR',
      );
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new ApiClientError(
        `Backend returned a non-JSON response (HTTP ${response.status}).`,
        'INVALID_RESPONSE',
        response.status,
      );
    }

    if (!response.ok) {
      const parsedError = apiErrorResponseSchema.safeParse(payload);
      if (parsedError.success) {
        throw new ApiClientError(
          parsedError.data.error.message,
          parsedError.data.error.code,
          response.status,
        );
      }
      throw new ApiClientError(
        `Backend request failed with HTTP ${response.status}.`,
        'HTTP_ERROR',
        response.status,
      );
    }

    const parsed = schema.safeParse(payload);
    if (!parsed.success) {
      throw new ApiClientError(
        'Backend response did not match the expected contract.',
        'SCHEMA_MISMATCH',
        response.status,
      );
    }

    return parsed.data;
  }

  return {
    getHealth(signal?: AbortSignal): Promise<HealthResponse> {
      return request('/health', healthResponseSchema, { signal });
    },
    getSystemInfo(signal?: AbortSignal): Promise<SystemInfoResponse> {
      return request('/system/info', systemInfoResponseSchema, { signal });
    },
    getMapCatalog(signal?: AbortSignal): Promise<MapCatalogResponse> {
      return request('/maps/catalog', mapCatalogResponseSchema, { signal });
    },
  };
}

export const apiClient = createApiClient();
