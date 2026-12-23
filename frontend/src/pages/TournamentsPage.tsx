import { useMemo, useState } from 'react';
import { ArrowRight, BarChart3, PlayCircle, Plus, Trophy, Users } from 'lucide-react';
import { DEMO_TOURNAMENTS } from '../data/demoData';
import type { DemoTournament, TournamentStatus } from '../types/app';
import { Badge, Button, Card, KpiCard, Modal, NoticeBanner, SearchInput } from '../components/ui';

const STATUS_FILTERS: readonly ('All' | TournamentStatus)[] = [
  'All',
  'Active',
  'Upcoming',
  'Completed',
];

export function TournamentsPage() {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | TournamentStatus>('All');
  const [seasonFilter, setSeasonFilter] = useState('All Seasons');
  const [selected, setSelected] = useState<DemoTournament | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const seasons = useMemo(
    () => ['All Seasons', ...new Set(DEMO_TOURNAMENTS.map((t) => t.season))],
    [],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DEMO_TOURNAMENTS.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (seasonFilter !== 'All Seasons' && item.season !== seasonFilter) return false;
      if (q && !`${item.name} ${item.season} ${item.subtitle}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [query, statusFilter, seasonFilter]);

  return (
    <>
      <div className="page-header">
        <div className="page-header-copy">
          <h1 className="page-title">Tournament Registry</h1>
          <p className="page-subtitle">
            Organize competitive BGMI splits, track participating rosters, and inspect match logs.
          </p>
        </div>
        <div className="page-actions">
          <Button variant="primary" onClick={() => setCreateOpen(true)}>
            <Plus size={15} aria-hidden="true" />
            <span>Create Tournament</span>
          </Button>
        </div>
      </div>

      <div className="grid-kpi-4">
        <KpiCard
          label="Total Tournaments"
          value={14}
          delta="+2 this quarter"
          deltaTone="secondary"
          icon={<Trophy size={16} />}
        />
        <KpiCard
          label="Active Events"
          value={3}
          delta="2 official • 1 scrim"
          deltaTone="success"
          icon={<PlayCircle size={16} />}
        />
        <KpiCard
          label="Teams Tracked"
          value={48}
          delta="16 Tier-1 rosters"
          deltaTone="muted"
          icon={<Users size={16} />}
        />
        <KpiCard
          label="Matches Tracked"
          value={412}
          delta="384 scored"
          deltaTone="secondary"
          icon={<BarChart3 size={16} />}
        />
      </div>

      <div className="filter-bar">
        <div className="filter-group">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Filter tournaments or seasons..."
            ariaLabel="Filter tournaments"
          />
          <div className="pill-group" role="group" aria-label="Filter by tournament status">
            {STATUS_FILTERS.map((status) => (
              <button
                key={status}
                type="button"
                className={`pill ${statusFilter === status ? 'pill--active' : ''}`}
                aria-pressed={statusFilter === status}
                onClick={() => setStatusFilter(status)}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
        <div className="row-wrap">
          <select
            className="select select--compact"
            value={seasonFilter}
            onChange={(e) => setSeasonFilter(e.target.value)}
            aria-label="Filter by season"
          >
            {seasons.map((season) => (
              <option key={season} value={season}>
                {season}
              </option>
            ))}
          </select>
          <span className="mono text-muted" style={{ fontSize: 12 }}>
            {filtered.length} events
          </span>
        </div>
      </div>

      <Card flush>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Tournament Name</th>
                <th>Season</th>
                <th>Start Date</th>
                <th>End Date</th>
                <th>Status</th>
                <th className="col-num">Teams</th>
                <th className="col-num">Matches</th>
                <th className="col-num">Details</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="table-primary-text">{item.name}</div>
                    <div className="table-secondary-text">{item.subtitle}</div>
                  </td>
                  <td className="mono text-variant">{item.season}</td>
                  <td className="text-variant">{item.startDate}</td>
                  <td className="text-variant">{item.endDate}</td>
                  <td>
                    <Badge
                      tone={
                        item.status === 'Active'
                          ? 'success'
                          : item.status === 'Upcoming'
                            ? 'warning'
                            : 'neutral'
                      }
                    >
                      {item.status}
                    </Badge>
                  </td>
                  <td className="col-num mono">{item.teams}</td>
                  <td className="col-num mono">{item.matches}</td>
                  <td className="col-num">
                    <Button variant="link" onClick={() => setSelected(item)}>
                      <span>Open</span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </Button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', color: 'var(--color-outline)' }}>
                    No sample tournaments match the active filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {selected && (
        <Modal
          title={selected.name}
          onClose={() => setSelected(null)}
          footer={
            <Button variant="secondary" size="sm" onClick={() => setSelected(null)}>
              Close
            </Button>
          }
        >
          <NoticeBanner>
            Sample preview only. Full tournament management, match linking, and standings
            persistence arrive in Phase 3+.
          </NoticeBanner>
          <div className="field-grid-2">
            <div className="metric-tile">
              <span className="metric-tile-label">Season</span>
              <span className="metric-tile-value">{selected.season}</span>
            </div>
            <div className="metric-tile">
              <span className="metric-tile-label">Status</span>
              <span className="metric-tile-value">{selected.status}</span>
            </div>
            <div className="metric-tile">
              <span className="metric-tile-label">Teams Tracked</span>
              <span className="metric-tile-value">{selected.teams}</span>
            </div>
            <div className="metric-tile">
              <span className="metric-tile-label">Matches Logged</span>
              <span className="metric-tile-value">{selected.matches}</span>
            </div>
          </div>
          <span className="text-muted" style={{ fontSize: 12 }}>
            Dates: {selected.startDate} — {selected.endDate}
          </span>
        </Modal>
      )}

      {createOpen && (
        <Modal
          title="Create Tournament (Deferred)"
          onClose={() => setCreateOpen(false)}
          footer={
            <Button variant="secondary" size="sm" onClick={() => setCreateOpen(false)}>
              Close
            </Button>
          }
        >
          <NoticeBanner>
            Tournament creation and SQLite persistence are intentionally deferred in Phase 2 (Stitch
            UI integration only). No records are saved.
          </NoticeBanner>
          <div className="field">
            <label className="field-label" htmlFor="demo-tournament-name">
              Tournament Name (preview only)
            </label>
            <input
              id="demo-tournament-name"
              className="input"
              placeholder="e.g. Regional Split 3"
              disabled
            />
          </div>
        </Modal>
      )}
    </>
  );
}
