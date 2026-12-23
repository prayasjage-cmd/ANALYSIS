import { useMemo, useState } from 'react';
import { ArrowRight, BarChart3, Plus, TrendingUp, Trophy, Users } from 'lucide-react';
import { DEMO_TEAMS } from '../data/demoData';
import type { DemoTeam, TeamTier } from '../types/app';
import { Sparkline } from '../components/charts/Charts';
import { Badge, Button, Card, KpiCard, Modal, NoticeBanner, SearchInput } from '../components/ui';

const TIER_FILTERS: readonly ('All' | TeamTier)[] = ['All', 'Tier-1', 'Tier-2', 'Scrims'];

export function TeamsPage() {
  const [query, setQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<'All' | TeamTier>('All');
  const [tournamentFilter, setTournamentFilter] = useState('All Tournaments');
  const [selected, setSelected] = useState<DemoTeam | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const tournaments = useMemo(
    () => ['All Tournaments', ...new Set(DEMO_TEAMS.map((t) => t.primaryTournament))],
    [],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DEMO_TEAMS.filter((team) => {
      if (tierFilter !== 'All' && team.tier !== tierFilter) return false;
      if (
        tournamentFilter !== 'All Tournaments' &&
        team.primaryTournament !== tournamentFilter
      ) {
        return false;
      }
      if (q && !`${team.name} ${team.tag} ${team.primaryTournament}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [query, tierFilter, tournamentFilter]);

  return (
    <>
      <div className="page-header">
        <div className="page-header-copy">
          <h1 className="page-title">Team Roster &amp; Performance</h1>
          <p className="page-subtitle">
            Compare fictional sample squads, track tournament participation, and inspect metrics.
          </p>
        </div>
        <div className="page-actions">
          <Button variant="primary" onClick={() => setAddOpen(true)}>
            <Plus size={15} aria-hidden="true" />
            <span>Add Team</span>
          </Button>
        </div>
      </div>

      <div className="grid-kpi-4">
        <KpiCard
          label="Teams Tracked"
          value={48}
          delta="16 Tier-1 rosters"
          deltaTone="secondary"
          icon={<Users size={16} />}
        />
        <KpiCard
          label="Active Rosters"
          value={24}
          delta="In 3 live events"
          deltaTone="success"
          icon={<Trophy size={16} />}
        />
        <KpiCard
          label="Avg Placement"
          value="#5.4"
          delta="-0.8 vs Split 1"
          deltaTone="success"
          icon={<BarChart3 size={16} />}
        />
        <KpiCard
          label="Avg Points / Match"
          value="11.8"
          delta="+1.4 pts trend"
          deltaTone="secondary"
          icon={<TrendingUp size={16} />}
        />
      </div>

      <div className="filter-bar">
        <div className="filter-group">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Filter teams, tags, or events..."
            ariaLabel="Filter teams"
          />
          <div className="pill-group" role="group" aria-label="Filter by team tier">
            {TIER_FILTERS.map((tier) => (
              <button
                key={tier}
                type="button"
                className={`pill ${tierFilter === tier ? 'pill--active' : ''}`}
                aria-pressed={tierFilter === tier}
                onClick={() => setTierFilter(tier)}
              >
                {tier}
              </button>
            ))}
          </div>
        </div>
        <div className="row-wrap">
          <select
            className="select select--compact"
            value={tournamentFilter}
            onChange={(e) => setTournamentFilter(e.target.value)}
            aria-label="Filter by tournament"
          >
            {tournaments.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <span className="mono text-muted" style={{ fontSize: 12 }}>
            {filtered.length} teams
          </span>
        </div>
      </div>

      <Card flush>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Team</th>
                <th>Tournament Participation</th>
                <th className="col-num">Matches</th>
                <th className="col-num">Avg Place</th>
                <th className="col-num">Total Kills</th>
                <th className="col-num">Total Points</th>
                <th>Trend (6M)</th>
                <th className="col-num">Profile</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((team) => (
                <tr key={team.id}>
                  <td>
                    <div className="entity-cell">
                      <span
                        className="monogram-tile"
                        style={{ backgroundColor: team.badgeBg, color: team.badgeColor }}
                      >
                        {team.initials}
                      </span>
                      <div>
                        <div className="table-primary-text">{team.name}</div>
                        <div className="table-secondary-text">
                          {team.tag} • {team.tier}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <span>{team.primaryTournament}</span>
                      {team.extraTournaments > 0 && (
                        <Badge mono>+{team.extraTournaments}</Badge>
                      )}
                    </span>
                  </td>
                  <td className="col-num mono">{team.matches}</td>
                  <td
                    className={`col-num mono ${team.avgPlacement <= 4.5 ? 'text-success' : 'text-variant'}`}
                  >
                    #{team.avgPlacement.toFixed(1)}
                  </td>
                  <td className="col-num mono">{team.totalKills}</td>
                  <td className="col-num mono text-primary-accent" style={{ fontWeight: 600 }}>
                    {team.totalPoints}
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Sparkline values={team.trendSeries} positive={team.trendPct >= 0} />
                      <span
                        className={`mono ${team.trendPct >= 0 ? 'text-success' : 'text-warning'}`}
                        style={{ fontSize: 11 }}
                      >
                        {team.trendPct >= 0 ? `+${team.trendPct}%` : `${team.trendPct}%`}
                      </span>
                    </div>
                  </td>
                  <td className="col-num">
                    <Button variant="link" onClick={() => setSelected(team)}>
                      <span>View</span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {selected && (
        <Modal
          title={`${selected.name} (${selected.tag})`}
          onClose={() => setSelected(null)}
          footer={
            <Button variant="secondary" size="sm" onClick={() => setSelected(null)}>
              Close
            </Button>
          }
        >
          <NoticeBanner>
            Fictional sample team for Phase 2 UI demonstration. Roster editing and database persistence
            are deferred to later phases.
          </NoticeBanner>
          <div className="field-grid-2">
            <div className="metric-tile">
              <span className="metric-tile-label">Tier</span>
              <span className="metric-tile-value">{selected.tier}</span>
            </div>
            <div className="metric-tile">
              <span className="metric-tile-label">Avg Placement</span>
              <span className="metric-tile-value">#{selected.avgPlacement.toFixed(1)}</span>
            </div>
            <div className="metric-tile">
              <span className="metric-tile-label">Total Kills</span>
              <span className="metric-tile-value">{selected.totalKills}</span>
            </div>
            <div className="metric-tile">
              <span className="metric-tile-label">Total Points</span>
              <span className="metric-tile-value">{selected.totalPoints}</span>
            </div>
          </div>
        </Modal>
      )}

      {addOpen && (
        <Modal
          title="Add Team (Deferred)"
          onClose={() => setAddOpen(false)}
          footer={
            <Button variant="secondary" size="sm" onClick={() => setAddOpen(false)}>
              Close
            </Button>
          }
        >
          <NoticeBanner>
            Team creation and SQLite roster persistence are deferred beyond Phase 2. No team is
            created or stored.
          </NoticeBanner>
        </Modal>
      )}
    </>
  );
}
