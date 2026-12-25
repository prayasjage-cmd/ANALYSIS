import { useEffect, useState } from 'react';
import {
  Archive,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CalendarClock,
  CheckCircle2,
  PlayCircle,
  Plus,
  RefreshCw,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import type {
  CreateTournamentInput,
  SortOrder,
  TournamentListResponse,
  TournamentRecord,
  TournamentSortBy,
  TournamentStatusValue,
  UpdateTournamentInput,
} from '@bgmi/shared';
import { apiClient, createApiClient, type ApiClientOptions } from '../lib/apiClient';
import { Badge, Button, Card, KpiCard, NoticeBanner, SearchInput } from '../components/ui';
import { TournamentFormModal } from '../components/tournaments/TournamentFormModal';

const STATUS_PILLS: readonly { value: '' | TournamentStatusValue; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const STATUS_DISPLAY: Record<
  TournamentStatusValue,
  { label: string; tone: 'success' | 'warning' | 'neutral' | 'error' }
> = {
  active: { label: 'Active', tone: 'success' },
  upcoming: { label: 'Upcoming', tone: 'warning' },
  completed: { label: 'Completed', tone: 'neutral' },
  cancelled: { label: 'Cancelled', tone: 'error' },
};

export interface TournamentsPageProps {
  readonly onOpenDetails: (id: string) => void;
  readonly clientOptions?: ApiClientOptions;
}

export function TournamentsPage({ onOpenDetails, clientOptions }: TournamentsPageProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | TournamentStatusValue>('');
  const [regionFilter, setRegionFilter] = useState('');
  const [startDateFilter, setStartDateFilter] = useState('');
  const [endDateFilter, setEndDateFilter] = useState('');
  const [includeArchived, setIncludeArchived] = useState(false);
  const [sortBy, setSortBy] = useState<TournamentSortBy>('startDate');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [page, setPage] = useState(1);

  const [data, setData] = useState<TournamentListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  const hasActiveFilters = Boolean(
    search.trim() || statusFilter || regionFilter || startDateFilter || endDateFilter || includeArchived,
  );

  useEffect(() => {
    const controller = new AbortController();
    const client = clientOptions ? createApiClient(clientOptions) : apiClient;

    client
      .listTournaments(
        {
          search: search.trim() || undefined,
          status: statusFilter || undefined,
          region: regionFilter || undefined,
          startDate: startDateFilter || undefined,
          endDate: endDateFilter || undefined,
          includeArchived,
          sortBy,
          sortOrder,
          page,
          limit: 20,
        },
        controller.signal,
      )
      .then((res) => {
        if (!controller.signal.aborted) {
          setData(res);
          setError(null);
          setLoading(false);
          setRefreshing(false);
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Unable to load tournaments.');
        setLoading(false);
        setRefreshing(false);
      });

    return () => controller.abort();
  }, [
    clientOptions,
    search,
    statusFilter,
    regionFilter,
    startDateFilter,
    endDateFilter,
    includeArchived,
    sortBy,
    sortOrder,
    page,
    reloadToken,
  ]);

  const triggerReload = () => {
    setRefreshing(data !== null);
    if (data === null) setLoading(true);
    setError(null);
    setReloadToken((t) => t + 1);
  };

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('');
    setRegionFilter('');
    setStartDateFilter('');
    setEndDateFilter('');
    setIncludeArchived(false);
    setPage(1);
  };

  const handleCreate = async (payload: CreateTournamentInput | UpdateTournamentInput) => {
    const client = clientOptions ? createApiClient(clientOptions) : apiClient;
    await client.createTournament(payload);
    setPage(1);
    setReloadToken((t) => t + 1);
  };

  const summary = data?.summary ?? {
    total: 0,
    active: 0,
    upcoming: 0,
    completed: 0,
    cancelled: 0,
    archived: 0,
  };
  const items: readonly TournamentRecord[] = data?.items ?? [];
  const totalInDb = summary.total + summary.archived;

  return (
    <>
      <div className="page-header">
        <div className="page-header-copy">
          <h1 className="page-title">Tournament Registry</h1>
          <p className="page-subtitle">
            Create, organize, and track BGMI tournaments stored locally in SQLite.
          </p>
        </div>
        <div className="page-actions">
          <Button
            variant="secondary"
            onClick={triggerReload}
            disabled={loading || refreshing}
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </Button>
          <Button variant="primary" onClick={() => setCreateOpen(true)}>
            <Plus size={15} aria-hidden="true" />
            <span>Create Tournament</span>
          </Button>
        </div>
      </div>

      <div className="grid-kpi-4">
        <KpiCard
          label="Active Registry"
          value={summary.total}
          delta={summary.archived > 0 ? `${summary.archived} archived` : 'Non-archived'}
          deltaTone="secondary"
          icon={<Trophy size={16} />}
        />
        <KpiCard
          label="Active Events"
          value={summary.active}
          delta="Currently running"
          deltaTone="success"
          icon={<PlayCircle size={16} />}
        />
        <KpiCard
          label="Upcoming Events"
          value={summary.upcoming}
          delta="Scheduled splits"
          deltaTone="warning"
          icon={<CalendarClock size={16} />}
        />
        <KpiCard
          label="Completed Events"
          value={summary.completed}
          delta={summary.cancelled > 0 ? `${summary.cancelled} cancelled` : 'Historical record'}
          deltaTone="muted"
          icon={<CheckCircle2 size={16} />}
        />
      </div>

      <div className="filter-bar">
        <div className="stack-sm" style={{ width: '100%', gap: 10 }}>
          <div className="filter-group" style={{ width: '100%' }}>
            <SearchInput
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              placeholder="Search tournament name or organizer..."
              ariaLabel="Search tournaments"
            />
            <div className="pill-group" role="group" aria-label="Filter by tournament status">
              {STATUS_PILLS.map((pill) => (
                <button
                  key={pill.label}
                  type="button"
                  className={`pill ${statusFilter === pill.value ? 'pill--active' : ''}`}
                  aria-pressed={statusFilter === pill.value}
                  onClick={() => {
                    setStatusFilter(pill.value);
                    setPage(1);
                  }}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
            <div className="row-wrap">
              <select
                className="select select--compact"
                value={regionFilter}
                onChange={(e) => {
                  setRegionFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by region"
              >
                <option value="">All Regions</option>
                {(data?.regions ?? []).map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>

              <input
                type="date"
                className="input"
                style={{ width: 150 }}
                value={startDateFilter}
                onChange={(e) => {
                  setStartDateFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter from start date"
              />
              <input
                type="date"
                className="input"
                style={{ width: 150 }}
                value={endDateFilter}
                onChange={(e) => {
                  setEndDateFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter to end date"
              />

              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12,
                  color: 'var(--color-on-surface-variant)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={includeArchived}
                  onChange={(e) => {
                    setIncludeArchived(e.target.checked);
                    setPage(1);
                  }}
                />
                <span>Include archived</span>
              </label>
            </div>

            <div className="row-wrap">
              <select
                className="select select--compact"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as TournamentSortBy);
                  setPage(1);
                }}
                aria-label="Sort tournaments by"
              >
                <option value="startDate">Sort: Start Date</option>
                <option value="endDate">Sort: End Date</option>
                <option value="name">Sort: Name</option>
                <option value="status">Sort: Status</option>
                <option value="createdAt">Sort: Created</option>
              </select>
              <Button
                size="sm"
                onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
                aria-label={`Sort order: ${sortOrder === 'asc' ? 'ascending' : 'descending'}`}
              >
                {sortOrder === 'asc' ? <ArrowUp size={13} /> : <ArrowDown size={13} />}
                <span>{sortOrder === 'asc' ? 'Asc' : 'Desc'}</span>
              </Button>
              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={handleResetFilters}>
                  <RotateCcw size={13} aria-hidden="true" />
                  <span>Reset</span>
                </Button>
              )}
              <span className="mono text-muted" style={{ fontSize: 12 }}>
                {data?.pagination.total ?? 0} events
              </span>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <NoticeBanner>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <span className="text-error">{error}</span>
            <Button size="sm" onClick={triggerReload}>
              Retry
            </Button>
          </div>
        </NoticeBanner>
      )}

      <Card flush>
        {loading && !data ? (
          <div style={{ padding: 36, textAlign: 'center', color: 'var(--color-outline)' }}>
            Loading tournaments from local SQLite database...
          </div>
        ) : items.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center' }} className="stack-sm">
            {totalInDb === 0 && !hasActiveFilters ? (
              <>
                <Trophy size={28} className="text-muted" style={{ margin: '0 auto' }} />
                <div style={{ fontSize: 15, fontWeight: 600 }}>No tournaments recorded yet</div>
                <p className="text-muted" style={{ margin: '0 auto 8px', maxWidth: 420, fontSize: 13 }}>
                  Your local SQLite database starts clean with zero sample tournaments. Create your
                  first tournament to begin tracking competitive splits.
                </p>
                <div style={{ marginTop: 6 }}>
                  <Button variant="primary" onClick={() => setCreateOpen(true)}>
                    <Plus size={15} aria-hidden="true" />
                    <span>Create Tournament</span>
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div style={{ fontSize: 14, fontWeight: 600 }}>No matching tournaments</div>
                <p className="text-muted" style={{ margin: 0, fontSize: 13 }}>
                  Adjust or reset your search and filter criteria.
                </p>
                <div style={{ marginTop: 8 }}>
                  <Button size="sm" onClick={handleResetFilters}>
                    Reset Filters
                  </Button>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tournament Name</th>
                  <th>Region</th>
                  <th>Start Date</th>
                  <th>End Date</th>
                  <th>Status</th>
                  <th className="col-num">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const statusMeta = STATUS_DISPLAY[item.status];
                  return (
                    <tr
                      key={item.id}
                      className="is-clickable"
                      onClick={() => onOpenDetails(item.id)}
                    >
                      <td>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span className="table-primary-text">{item.name}</span>
                          {item.archivedAt && (
                            <Badge tone="neutral">
                              <Archive size={11} aria-hidden="true" />
                              Archived
                            </Badge>
                          )}
                        </div>
                        <div className="table-secondary-text">
                          {item.organizer ?? item.format ?? 'Local tournament record'}
                        </div>
                      </td>
                      <td className="text-variant">{item.region ?? '—'}</td>
                      <td className="mono text-variant">{item.startDate ?? '—'}</td>
                      <td className="mono text-variant">{item.endDate ?? '—'}</td>
                      <td>
                        <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                      </td>
                      <td className="col-num" onClick={(e) => e.stopPropagation()}>
                        <Button variant="link" onClick={() => onOpenDetails(item.id)}>
                          <span>Open</span>
                          <ArrowRight size={13} aria-hidden="true" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {data && data.pagination.totalPages > 1 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 16px',
              borderTop: '1px solid var(--color-border-subtle)',
              fontSize: 12,
            }}
          >
            <span className="mono text-muted">
              Page {data.pagination.page} of {data.pagination.totalPages}
            </span>
            <div className="row-wrap">
              <Button
                size="sm"
                disabled={data.pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <Button
                size="sm"
                disabled={data.pagination.page >= data.pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      {createOpen && (
        <TournamentFormModal
          mode="create"
          onClose={() => setCreateOpen(false)}
          onSubmit={handleCreate}
        />
      )}
    </>
  );
}
