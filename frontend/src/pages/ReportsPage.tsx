import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { getMapById } from '@bgmi/shared';
import {
  CANONICAL_MAPS,
  DEMO_PLAYERS,
  DEMO_REPORT_ROWS,
  DEMO_TEAMS,
  DEMO_TOURNAMENTS,
} from '../data/demoData';
import { GroupedBarChart, LineChart } from '../components/charts/Charts';
import { Badge, Button, Card, Modal, NoticeBanner } from '../components/ui';

const REPORT_TABS = [
  'Match Reports',
  'Team Performance',
  'Player Performance',
  'Tournament Summaries',
] as const;

const REPORT_HEADINGS: Record<(typeof REPORT_TABS)[number], string> = {
  'Match Reports': 'Match Performance Report',
  'Team Performance': 'Team Performance Report',
  'Player Performance': 'Player Performance Report',
  'Tournament Summaries': 'Tournament Summary Report',
};

export function ReportsPage() {
  const [activeTab, setActiveTab] = useState<(typeof REPORT_TABS)[number]>('Match Reports');
  const [tournament, setTournament] = useState('All Tournaments');
  const [team, setTeam] = useState('All Teams');
  const [player, setPlayer] = useState('All Players');
  const [mapFilter, setMapFilter] = useState('All Maps');
  const [date, setDate] = useState('2026-12-19');
  const [exportOpen, setExportOpen] = useState(false);

  const filteredRows = useMemo(() => {
    return DEMO_REPORT_ROWS.filter((row) => {
      if (tournament !== 'All Tournaments' && row.tournament !== tournament) return false;
      if (team !== 'All Teams' && row.teamName !== team) return false;
      if (mapFilter !== 'All Maps' && row.mapId !== mapFilter) return false;
      return true;
    });
  }, [tournament, team, mapFilter]);

  const groupedBars = DEMO_TEAMS.slice(0, 5).map((t) => ({
    label: t.tag,
    primary: Math.max(4, Math.round((t.totalPoints - t.totalKills) / 15)),
    secondary: Math.round(t.totalKills / 15),
  }));

  return (
    <>
      <div className="page-header">
        <div className="page-header-copy">
          <h1 className="page-title">Analytical Reports &amp; Exports</h1>
          <p className="page-subtitle">
            Preview structured match, team, player, and tournament summaries for coaching reviews.
          </p>
        </div>
        <div className="page-actions">
          <Badge>Preview Ready</Badge>
          <Button variant="primary" onClick={() => setExportOpen(true)}>
            <Download size={14} aria-hidden="true" />
            <span>Export Excel</span>
          </Button>
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label="Report categories">
        {REPORT_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            className={`tab-btn ${activeTab === tab ? 'tab-btn--active' : ''}`}
            aria-selected={activeTab === tab}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="filter-bar">
        <div className="field-grid-5" style={{ width: '100%' }}>
          <div className="field">
            <label className="field-label" htmlFor="rp-tournament">
              Tournament
            </label>
            <select
              id="rp-tournament"
              className="select"
              value={tournament}
              onChange={(e) => setTournament(e.target.value)}
            >
              <option value="All Tournaments">All Tournaments</option>
              {DEMO_TOURNAMENTS.map((t) => (
                <option key={t.id} value={t.name}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="rp-team">
              Team
            </label>
            <select
              id="rp-team"
              className="select"
              value={team}
              onChange={(e) => setTeam(e.target.value)}
            >
              <option value="All Teams">All Teams</option>
              {DEMO_TEAMS.map((t) => (
                <option key={t.id} value={t.name}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="rp-player">
              Player
            </label>
            <select
              id="rp-player"
              className="select"
              value={player}
              onChange={(e) => setPlayer(e.target.value)}
            >
              <option value="All Players">All Players</option>
              {DEMO_PLAYERS.map((p) => (
                <option key={p.id} value={p.handle}>
                  {p.handle}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="rp-map">
              Map
            </label>
            <select
              id="rp-map"
              className="select"
              value={mapFilter}
              onChange={(e) => setMapFilter(e.target.value)}
            >
              <option value="All Maps">All Maps</option>
              {CANONICAL_MAPS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="rp-date">
              Date
            </label>
            <input
              id="rp-date"
              type="date"
              className="input"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
        </div>
      </div>

      <Card>
        <div className="card-header">
          <div>
            <span className="mono text-secondary-accent" style={{ fontSize: 11 }}>
              REPORT PREVIEW • ILLUSTRATIVE SAMPLE
            </span>
            <h2 className="card-title" style={{ fontSize: 19, marginTop: 4 }}>
              {REPORT_HEADINGS[activeTab]}
            </h2>
            <p className="card-subtitle">
              Scope: {tournament} • {team} •{' '}
              {mapFilter === 'All Maps' ? 'All Maps' : getMapById(mapFilter)?.name ?? mapFilter} •{' '}
              {date}
            </p>
          </div>
          <Badge mono>{filteredRows.length} records</Badge>
        </div>

        <div className="grid-2-col" style={{ marginBottom: 18 }}>
          <Card compact>
            <div className="card-header" style={{ marginBottom: 10 }}>
              <span style={{ fontSize: 12, fontWeight: 600 }}>
                Points Composition (Placement vs Kills)
              </span>
              <div className="chart-legend">
                <span className="legend-item">
                  <span className="legend-swatch" style={{ backgroundColor: '#B4C5FF' }} />
                  Place
                </span>
                <span className="legend-item">
                  <span className="legend-swatch" style={{ backgroundColor: '#4CD7F6' }} />
                  Kills
                </span>
              </div>
            </div>
            <GroupedBarChart data={groupedBars} />
          </Card>

          <Card compact>
            <div className="card-header" style={{ marginBottom: 10 }}>
              <span style={{ fontSize: 12, fontWeight: 600 }}>Average Placement Trend</span>
              <span className="mono text-success" style={{ fontSize: 11 }}>
                Top-5 Rate: 68%
              </span>
            </div>
            <LineChart
              labels={['M-009', 'M-010', 'M-011', 'M-012', 'M-013', 'M-014']}
              series={[{ name: 'Avg Rank Score', color: '#4EDEA3', values: [4, 5, 4.5, 6.2, 6.8, 7.6] }]}
              height={172}
              yMax={10}
              yTicks={[0, 5, 10]}
              ariaLabel="Average placement trend"
            />
          </Card>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Match</th>
                <th>Tournament</th>
                <th>Map</th>
                <th>Team</th>
                <th className="col-num">Place</th>
                <th className="col-num">Kills</th>
                <th className="col-num">Points</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row, idx) => (
                <tr key={`${row.matchId}-${row.teamTag}-${idx}`}>
                  <td className="mono" style={{ fontWeight: 600 }}>
                    {row.matchId}
                  </td>
                  <td>{row.tournament}</td>
                  <td>{getMapById(row.mapId)?.name ?? row.mapId}</td>
                  <td>{row.teamName}</td>
                  <td className="col-num mono">#{row.placement}</td>
                  <td className="col-num mono text-secondary-accent">{row.kills}</td>
                  <td className="col-num mono text-primary-accent" style={{ fontWeight: 600 }}>
                    {row.totalPts}
                  </td>
                </tr>
              ))}
              {filteredRows.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--color-outline)' }}>
                    No sample report rows match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {exportOpen && (
        <Modal
          title="Export Excel (Deferred)"
          onClose={() => setExportOpen(false)}
          footer={
            <Button variant="secondary" size="sm" onClick={() => setExportOpen(false)}>
              Close
            </Button>
          }
        >
          <NoticeBanner>
            Excel / PDF report export generation is not implemented in Phase 2 (Stitch UI
            integration only). No file has been generated or saved.
          </NoticeBanner>
        </Modal>
      )}
    </>
  );
}
