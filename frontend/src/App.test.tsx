import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MAP_CATALOG } from '@bgmi/shared';
import { App } from './App';
import { ApiClientError, createApiClient } from './lib/apiClient';
import { SystemStatusPanel } from './features/system-status/SystemStatusPanel';

afterEach(() => {
  cleanup();
  window.history.pushState({}, '', '/');
});

function mockJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function createApiFetchMock() {
  return vi.fn<typeof fetch>().mockImplementation(async (input) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (url.endsWith('/api/health')) {
      return mockJsonResponse({
        status: 'ok',
        appName: 'BGMI Analyst HQ',
        environment: 'test',
        timestamp: new Date().toISOString(),
      });
    }
    if (url.endsWith('/api/system/info')) {
      return mockJsonResponse({
        appName: 'BGMI Analyst HQ',
        apiVersion: '0.1.0',
        nodeVersion: 'v26.13.0',
        localFirstMode: true,
        database: {
          driver: 'better-sqlite3',
          status: 'ready',
          experimental: false,
          sqliteVersion: '3.54.1',
        },
      });
    }
    if (url.endsWith('/api/maps/catalog')) {
      return mockJsonResponse({
        maps: [...MAP_CATALOG],
        total: MAP_CATALOG.length,
      });
    }
    return mockJsonResponse(
      {
        error: { code: 'NOT_FOUND', message: 'Not found' },
        timestamp: new Date().toISOString(),
      },
      404,
    );
  });
}

describe('Phase 2 Stitch shell & navigation', () => {
  it('renders application shell, sidebar items, and live backend status on Dashboard', async () => {
    const fetchMock = createApiFetchMock();
    window.scrollTo = vi.fn();

    render(<App clientOptions={{ fetchImpl: fetchMock }} />);

    expect(screen.getByRole('heading', { name: 'Welcome to BGMI Analyst HQ' })).toBeTruthy();
    expect(screen.getByText('Points Distribution')).toBeTruthy();

    await waitFor(() => {
      expect(screen.getByText('better-sqlite3 ready')).toBeTruthy();
    });

    const navLabels = [
      'Dashboard',
      'Tournaments',
      'Teams',
      'Match Analysis',
      'Tactical Map',
      'Player Analysis',
      'Reports',
      'Settings',
    ];
    for (const label of navLabels) {
      expect(screen.getByRole('button', { name: label })).toBeTruthy();
    }
  });

  it('navigates across all eight screens and loads live data on Settings', async () => {
    const fetchMock = createApiFetchMock();
    window.scrollTo = vi.fn();

    render(<App clientOptions={{ fetchImpl: fetchMock }} />);

    fireEvent.click(screen.getByRole('button', { name: 'Tournaments' }));
    expect(screen.getByRole('heading', { name: 'Tournament Registry' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Teams' }));
    expect(screen.getByRole('heading', { name: 'Team Roster & Performance' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Match Analysis' }));
    expect(screen.getByRole('heading', { name: 'Match Analysis Workbench' })).toBeTruthy();
    // Canonical 9-map catalog includes Rondo and Custom
    const mapSelect = screen.getByLabelText('Map') as HTMLSelectElement;
    expect(mapSelect.options.length).toBe(9);

    fireEvent.click(screen.getByRole('button', { name: 'Tactical Map' }));
    expect(screen.getByLabelText('Select tactical map')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(screen.getByText('125%')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Player Analysis' }));
    expect(screen.getByRole('heading', { name: 'Player Performance & Directory' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Reports' }));
    expect(screen.getByRole('heading', { name: 'Analytical Reports & Exports' })).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Team Performance' }));
    expect(screen.getByRole('heading', { name: 'Team Performance Report' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    expect(screen.getByRole('heading', { name: 'Workspace Settings' })).toBeTruthy();
    await waitFor(() => {
      expect(screen.getByText('3.54.1')).toBeTruthy();
      expect(screen.getByText('Rondo')).toBeTruthy();
      expect(screen.getByText('Custom')).toBeTruthy();
    });
  });

  it('filters tournaments and opens honest deferred modal on Create Tournament', () => {
    const fetchMock = createApiFetchMock();
    window.scrollTo = vi.fn();

    render(<App clientOptions={{ fetchImpl: fetchMock }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Tournaments' }));

    fireEvent.click(screen.getByRole('button', { name: 'Upcoming' }));
    expect(screen.getByText('1 events')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Create Tournament' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText(/intentionally deferred in Phase 2/i)).toBeTruthy();
  });

  it('recalculates Match Analysis points live when kills/placement change', () => {
    const fetchMock = createApiFetchMock();
    window.scrollTo = vi.fn();

    render(<App clientOptions={{ fetchImpl: fetchMock }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Match Analysis' }));

    const placementInput = screen.getByLabelText('Placement');
    const killsInput = screen.getByLabelText('Kills');
    fireEvent.change(placementInput, { target: { value: '1' } });
    fireEvent.change(killsInput, { target: { value: '8' } });

    expect(screen.getByText('10 placement + 8 kill pts')).toBeTruthy();
  });
});

describe('Phase 1 API client & SystemStatusPanel compatibility', () => {
  it('handles unavailable backend gracefully without crashing', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockRejectedValueOnce(new TypeError('Failed to fetch'));

    render(<SystemStatusPanel clientOptions={{ fetchImpl: fetchMock }} />);

    await waitFor(() => {
      expect(screen.getByText('Unavailable')).toBeTruthy();
    });
    expect(screen.getByRole('alert')).toBeTruthy();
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
