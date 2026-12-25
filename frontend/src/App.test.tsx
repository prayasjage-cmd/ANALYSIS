import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MAP_CATALOG, type TournamentRecord } from '@bgmi/shared';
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

function createStatefulApiMock(initialTournaments: TournamentRecord[] = []) {
  const store = [...initialTournaments];

  const summarize = () => ({
    total: store.filter((t) => !t.archivedAt).length,
    active: store.filter((t) => !t.archivedAt && t.status === 'active').length,
    upcoming: store.filter((t) => !t.archivedAt && t.status === 'upcoming').length,
    completed: store.filter((t) => !t.archivedAt && t.status === 'completed').length,
    cancelled: store.filter((t) => !t.archivedAt && t.status === 'cancelled').length,
    archived: store.filter((t) => Boolean(t.archivedAt)).length,
  });

  return vi.fn<typeof fetch>().mockImplementation(async (input, init) => {
    const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const url = new URL(rawUrl, 'http://127.0.0.1:5173');
    const method = init?.method ?? 'GET';

    if (url.pathname === '/api/health') {
      return mockJsonResponse({
        status: 'ok',
        appName: 'BGMI Analyst HQ',
        environment: 'test',
        timestamp: new Date().toISOString(),
      });
    }
    if (url.pathname === '/api/system/info') {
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
    if (url.pathname === '/api/maps/catalog') {
      return mockJsonResponse({ maps: [...MAP_CATALOG], total: MAP_CATALOG.length });
    }
    if (url.pathname === '/api/tournaments' && method === 'GET') {
      const includeArchived = url.searchParams.get('includeArchived') === 'true';
      const search = (url.searchParams.get('search') ?? '').toLowerCase();
      const status = url.searchParams.get('status') ?? '';

      const items = store.filter((t) => {
        if (!includeArchived && t.archivedAt) return false;
        if (status && t.status !== status) return false;
        if (search && !`${t.name} ${t.organizer ?? ''}`.toLowerCase().includes(search)) return false;
        return true;
      });
      return mockJsonResponse({
        items,
        pagination: { page: 1, limit: 20, total: items.length, totalPages: items.length ? 1 : 0 },
        summary: summarize(),
        regions: [...new Set(store.filter((t) => t.region).map((t) => t.region!))],
      });
    }
    if (url.pathname === '/api/tournaments' && method === 'POST') {
      const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
      const now = new Date().toISOString();
      const created: TournamentRecord = {
        id: `trn-${store.length + 1}`,
        name: String(body.name ?? ''),
        organizer: (body.organizer as string | null) ?? null,
        region: (body.region as string | null) ?? null,
        format: (body.format as string | null) ?? null,
        startDate: (body.startDate as string | null) ?? null,
        endDate: (body.endDate as string | null) ?? null,
        status: (body.status as TournamentRecord['status']) ?? 'upcoming',
        description: (body.description as string | null) ?? null,
        archivedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      store.push(created);
      return mockJsonResponse(created, 201);
    }

    const detailMatch = /^\/api\/tournaments\/([^/]+)$/.exec(url.pathname);
    if (detailMatch && method === 'GET') {
      const found = store.find((t) => t.id === detailMatch[1]);
      return found
        ? mockJsonResponse(found)
        : mockJsonResponse(
            { error: { code: 'TOURNAMENT_NOT_FOUND', message: 'Not found' }, timestamp: new Date().toISOString() },
            404,
          );
    }
    if (detailMatch && method === 'PUT') {
      const idx = store.findIndex((t) => t.id === detailMatch[1]);
      if (idx === -1) return mockJsonResponse({ error: { code: 'NOT_FOUND', message: 'Not found' }, timestamp: new Date().toISOString() }, 404);
      const body = JSON.parse(String(init?.body ?? '{}')) as Partial<TournamentRecord>;
      store[idx] = { ...store[idx]!, ...body, updatedAt: new Date().toISOString() };
      return mockJsonResponse(store[idx]);
    }
    const statusMatch = /^\/api\/tournaments\/([^/]+)\/status$/.exec(url.pathname);
    if (statusMatch && method === 'PATCH') {
      const idx = store.findIndex((t) => t.id === statusMatch[1]);
      const body = JSON.parse(String(init?.body ?? '{}')) as { status: TournamentRecord['status'] };
      store[idx] = { ...store[idx]!, status: body.status, updatedAt: new Date().toISOString() };
      return mockJsonResponse(store[idx]);
    }
    const archMatch = /^\/api\/tournaments\/([^/]+)\/archive$/.exec(url.pathname);
    if (archMatch && method === 'PATCH') {
      const idx = store.findIndex((t) => t.id === archMatch[1]);
      store[idx] = { ...store[idx]!, archivedAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      return mockJsonResponse(store[idx]);
    }

    return mockJsonResponse(
      { error: { code: 'NOT_FOUND', message: 'Not found' }, timestamp: new Date().toISOString() },
      404,
    );
  });
}

describe('Phase 2–4 Shell, Navigation & Tournament Management', () => {
  it('renders application shell, sidebar items, and live backend status on Dashboard', async () => {
    const fetchMock = createStatefulApiMock();
    window.scrollTo = vi.fn();

    render(<App clientOptions={{ fetchImpl: fetchMock }} />);

    expect(screen.getByRole('heading', { name: 'Welcome to BGMI Analyst HQ' })).toBeTruthy();
    await waitFor(() => {
      expect(screen.getByText('better-sqlite3 ready')).toBeTruthy();
    });

    for (const label of [
      'Dashboard',
      'Tournaments',
      'Teams',
      'Match Analysis',
      'Tactical Map',
      'Player Analysis',
      'Reports',
      'Settings',
    ]) {
      expect(screen.getByRole('button', { name: label })).toBeTruthy();
    }
  });

  it('navigates across all eight screens and loads live data on Settings', async () => {
    const fetchMock = createStatefulApiMock();
    window.scrollTo = vi.fn();

    render(<App clientOptions={{ fetchImpl: fetchMock }} />);

    fireEvent.click(screen.getByRole('button', { name: 'Tournaments' }));
    expect(screen.getByRole('heading', { name: 'Tournament Registry' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Teams' }));
    expect(screen.getByRole('heading', { name: 'Team Roster & Performance' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Match Analysis' }));
    expect((screen.getByLabelText('Map') as HTMLSelectElement).options.length).toBe(9);

    fireEvent.click(screen.getByRole('button', { name: 'Tactical Map' }));
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(screen.getByText('125%')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Player Analysis' }));
    expect(screen.getByRole('heading', { name: 'Player Performance & Directory' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Reports' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Team Performance' }));
    expect(screen.getByRole('heading', { name: 'Team Performance Report' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    await waitFor(() => {
      expect(screen.getByText('3.54.1')).toBeTruthy();
      expect(screen.getByText('Rondo')).toBeTruthy();
      expect(screen.getByText('Custom')).toBeTruthy();
    });
  });

  it('shows empty state, validates create form, creates, edits, updates status, and archives tournament', async () => {
    const fetchMock = createStatefulApiMock();
    window.scrollTo = vi.fn();

    render(<App clientOptions={{ fetchImpl: fetchMock }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Tournaments' }));

    await waitFor(() => {
      expect(screen.getByText('No tournaments recorded yet')).toBeTruthy();
    });

    // Open create modal and test inline validation
    fireEvent.click(screen.getAllByRole('button', { name: 'Create Tournament' })[0]!);
    fireEvent.click(screen.getByRole('dialog').querySelector('button[type="submit"]')!);
    expect(screen.getByText('Tournament name is required.')).toBeTruthy();

    // Fill valid tournament and submit
    fireEvent.change(screen.getByLabelText(/Tournament Name/i), { target: { value: 'Autumn Cup' } });
    fireEvent.change(screen.getByLabelText('Start Date'), { target: { value: '2026-10-01' } });
    fireEvent.change(screen.getByLabelText('End Date'), { target: { value: '2026-09-01' } });
    fireEvent.click(screen.getByRole('dialog').querySelector('button[type="submit"]')!);
    expect(screen.getByText('End date cannot be earlier than start date.')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('End Date'), { target: { value: '2026-10-15' } });
    fireEvent.change(screen.getByLabelText('Region'), { target: { value: 'India' } });
    fireEvent.click(screen.getByRole('dialog').querySelector('button[type="submit"]')!);

    await waitFor(() => {
      expect(screen.getByText('Autumn Cup')).toBeTruthy();
    });

    // Open details
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Autumn Cup' })).toBeTruthy();
    });

    // Edit tournament
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.change(screen.getByLabelText(/Tournament Name/i), {
      target: { value: 'Autumn Cup Finals' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Autumn Cup Finals' })).toBeTruthy();
    });

    // Update status
    fireEvent.change(screen.getByLabelText('Change tournament status'), {
      target: { value: 'active' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Update Status' }));
    await waitFor(() => {
      expect(screen.getByText('Active')).toBeTruthy();
    });

    // Archive with confirmation
    fireEvent.click(screen.getByRole('button', { name: 'Archive' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Archive' }));
    await waitFor(() => {
      expect(screen.getByText('Archived')).toBeTruthy();
    });

    // Return to default active list — archived tournament is hidden
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    await waitFor(() => {
      expect(screen.queryByText('Autumn Cup Finals')).toBeNull();
    });

    // Toggle include archived — tournament appears
    fireEvent.click(screen.getByLabelText('Include archived'));
    await waitFor(() => {
      expect(screen.getByText('Autumn Cup Finals')).toBeTruthy();
    });
  });

  it('displays API error state when tournament fetch fails', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async (input) => {
      const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (rawUrl.includes('/api/tournaments')) {
        return mockJsonResponse(
          { error: { code: 'DB_ERROR', message: 'Database unavailable' }, timestamp: new Date().toISOString() },
          500,
        );
      }
      if (rawUrl.includes('/api/health')) {
        return mockJsonResponse({ status: 'ok', appName: 'BGMI Analyst HQ', environment: 'test', timestamp: new Date().toISOString() });
      }
      if (rawUrl.includes('/api/system/info')) {
        return mockJsonResponse({
          appName: 'BGMI Analyst HQ',
          apiVersion: '0.1.0',
          nodeVersion: 'v26.13.0',
          localFirstMode: true,
          database: { driver: 'better-sqlite3', status: 'ready', experimental: false, sqliteVersion: '3.54.1' },
        });
      }
      return mockJsonResponse({ maps: [...MAP_CATALOG], total: MAP_CATALOG.length });
    });
    window.scrollTo = vi.fn();

    render(<App clientOptions={{ fetchImpl: fetchMock }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Tournaments' }));
    await waitFor(() => {
      expect(screen.getByText('Database unavailable')).toBeTruthy();
    });
  });

  it('recalculates Match Analysis points live when kills/placement change', () => {
    const fetchMock = createStatefulApiMock();
    window.scrollTo = vi.fn();

    render(<App clientOptions={{ fetchImpl: fetchMock }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Match Analysis' }));

    fireEvent.change(screen.getByLabelText('Placement'), { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText('Kills'), { target: { value: '8' } });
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
        { error: { code: 'NOT_FOUND', message: 'Route not found' }, timestamp: new Date().toISOString() },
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
