import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { createApiClient, ApiClientError } from './lib/apiClient';
import { SystemStatusPanel } from './features/system-status/SystemStatusPanel';

afterEach(() => {
  cleanup();
});

function mockJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('Frontend foundation', () => {
  it('renders application title, frontend status, and connected backend state', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      mockJsonResponse({
        status: 'ok',
        appName: 'BGMI Analyst HQ',
        environment: 'test',
        timestamp: new Date().toISOString(),
      }),
    );

    render(<SystemStatusPanel clientOptions={{ fetchImpl: fetchMock }} />);

    expect(screen.getByRole('heading', { name: 'BGMI Analyst HQ' })).toBeTruthy();
    expect(screen.getByText('Running')).toBeTruthy();

    await waitFor(() => {
      expect(screen.getByText('Connected')).toBeTruthy();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/health',
      expect.objectContaining({ headers: expect.objectContaining({ Accept: 'application/json' }) }),
    );
  });

  it('handles unavailable backend gracefully without crashing', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockRejectedValueOnce(new TypeError('Failed to fetch'));

    render(<SystemStatusPanel clientOptions={{ fetchImpl: fetchMock }} />);

    await waitFor(() => {
      expect(screen.getByText('Unavailable')).toBeTruthy();
    });
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Retry connection' })).toBeTruthy();
  });

  it('apiClient surfaces structured API error responses', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      mockJsonResponse(
        {
          error: {
            code: 'NOT_FOUND',
            message: 'Route not found: GET /api/missing',
          },
          timestamp: new Date().toISOString(),
        },
        404,
      ),
    );

    const client = createApiClient({ fetchImpl: fetchMock });
    await expect(client.getHealth()).rejects.toMatchObject({
      name: 'ApiClientError',
      code: 'NOT_FOUND',
      statusCode: 404,
    });
    await expect(
      createApiClient({
        fetchImpl: vi.fn<typeof fetch>().mockRejectedValueOnce(new Error('ECONNREFUSED')),
      }).getHealth(),
    ).rejects.toBeInstanceOf(ApiClientError);
  });
});
