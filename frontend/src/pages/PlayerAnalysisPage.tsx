import { useMemo, useState } from 'react';
import { getMapById } from '@bgmi/shared';
import { DEMO_PLAYERS } from '../data/demoData';
import type { PlayerRole } from '../types/app';
import { LineChart, Sparkline } from '../components/charts/Charts';
import { Badge, Card, SearchInput } from '../components/ui';

const ROLE_FILTERS: readonly ('All' | PlayerRole)[] = [
  'All',
  'IGL',
  'Assaulter',
  'Support',
  'Sniper',
];

export function PlayerAnalysisPage() {
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'All' | PlayerRole>('All');
  const [teamFilter, setTeamFilter] = useState('All Teams');
  const [selectedId, setSelectedId] = useState(DEMO_PLAYERS[0]!.id);
  const [compareA, setCompareA] = useState(DEMO_PLAYERS[0]!.id);
  const [compareB, setCompareB] = useState(DEMO_PLAYERS[1]!.id);

  const teamOptions = useMemo(
    () => ['All Teams', ...new Set(DEMO_PLAYERS.map((p) => p.teamTag))],
    [],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DEMO_PLAYERS.filter((p) => {
      if (roleFilter !== 'All' && p.role !== roleFilter) return false;
      if (teamFilter !== 'All Teams' && p.teamTag !== teamFilter) return false;
      if (q && !`${p.handle} ${p.teamName} ${p.teamTag} ${p.role}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [query, roleFilter, teamFilter]);

  const selected = DEMO_PLAYERS.find((p) => p.id === selectedId) ?? DEMO_PLAYERS[0]!;
  const playerA = DEMO_PLAYERS.find((p) => p.id === compareA) ?? DEMO_PLAYERS[0]!;
  const playerB = DEMO_PLAYERS.find((p) => p.id === compareB) ?? DEMO_PLAYERS[1]!;

  const compareMetrics = [
    { label: 'Average Kills / Match', a: playerA.avgKills, b: playerB.avgKills, max: 3.5 },
    { label: 'Total Kills', a: playerA.kills, b: playerB.kills, max: 140 },
    { label: 'Average Damage / Match', a: playerA.avgDamage, b: playerB.avgDamage, max: 600 },
    { label: 'Matches Played', a: playerA.matches, b: playerB.matches, max: 60 },
  ];

  return (
    <>
      <div className="page-header">
        <div className="page-header-copy">
          <h1 className="page-title">Player Performance &amp; Directory</h1>
          <p className="page-subtitle">
            Evaluate fictional sample players, match logs, and head-to-head comparisons.
          </p>
        </div>
        <span className="mono text-muted" style={{ fontSize: 12 }}>
          {filtered.length} players tracked
        </span>
      </div>

      <div className="filter-bar">
        <div className="filter-group">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Filter players or teams..."
            ariaLabel="Filter players"
          />
          <div className="pill-group" role="group" aria-label="Filter by player role">
            {ROLE_FILTERS.map((role) => (
              <button
                key={role}
                type="button"
                className={`pill ${roleFilter === role ? 'pill--active' : ''}`}
                aria-pressed={roleFilter === role}
                onClick={() => setRoleFilter(role)}
              >
                {role}
              </button>
            ))}
          </div>
        </div>
        <select
          className="select select--compact"
          value={teamFilter}
          onChange={(e) => setTeamFilter(e.target.value)}
          aria-label="Filter by team"
        >
          {teamOptions.map((tag) => (
            <option key={tag} value={tag}>
              {tag}
            </option>
          ))}
        </select>
      </div>

      <div className="grid-player-layout">
        <Card flush>
          <div className="card-header" style={{ padding: '16px 20px', marginBottom: 0 }}>
            <h3 className="card-title">Player Directory</h3>
            <span className="text-muted" style={{ fontSize: 12 }}>
              Select a player to inspect match log
            </span>
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Player</th>
                  <th>Team</th>
                  <th className="col-num">Matches</th>
                  <th className="col-num">Kills</th>
                  <th className="col-num">Avg Kills</th>
                  <th>Trend</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((player) => (
                  <tr
                    key={player.id}
                    className={`is-clickable ${selected.id === player.id ? 'is-selected' : ''}`}
                    onClick={() => setSelectedId(player.id)}
                  >
                    <td>
                      <div className="entity-cell">
                        <span
                          className="monogram-tile"
                          style={{
                            backgroundColor: 'var(--color-surface-high)',
                            color: 'var(--color-on-surface)',
                          }}
                        >
                          {player.initials}
                        </span>
                        <div>
                          <div className="table-primary-text">{player.handle}</div>
                          <div className="table-secondary-text">{player.role}</div>
                        </div>
                      </div>
                    </td>
                    <td className="mono text-variant">{player.teamTag}</td>
                    <td className="col-num mono">{player.matches}</td>
                    <td className="col-num mono text-primary-accent">{player.kills}</td>
                    <td className="col-num mono text-secondary-accent">
                      {player.avgKills.toFixed(2)}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Sparkline values={player.trendSeries} positive={player.trendPct >= 0} />
                        <span
                          className={`mono ${player.trendPct >= 0 ? 'text-success' : 'text-warning'}`}
                          style={{ fontSize: 11 }}
                        >
                          {player.trendPct >= 0 ? `+${player.trendPct}%` : `${player.trendPct}%`}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <div className="card-header">
            <div className="entity-cell">
              <span
                className="monogram-tile"
                style={{
                  backgroundColor: 'var(--color-primary-container)',
                  color: 'var(--color-on-primary-container)',
                }}
              >
                {selected.initials}
              </span>
              <div>
                <h3 className="card-title">{selected.handle}</h3>
                <p className="card-subtitle">
                  {selected.teamName} • {selected.role}
                </p>
              </div>
            </div>
            <Badge tone={selected.trendPct >= 0 ? 'success' : 'warning'} mono>
              {selected.trendPct >= 0 ? `+${selected.trendPct}%` : `${selected.trendPct}%`}
            </Badge>
          </div>

          <div className="field-grid-2" style={{ marginBottom: 16 }}>
            <div className="metric-tile">
              <span className="metric-tile-label">Matches Played</span>
              <span className="metric-tile-value" style={{ fontSize: 20 }}>
                {selected.matches}
              </span>
            </div>
            <div className="metric-tile">
              <span className="metric-tile-label">Total Kills</span>
              <span className="metric-tile-value text-primary-accent" style={{ fontSize: 20 }}>
                {selected.kills}
              </span>
            </div>
            <div className="metric-tile">
              <span className="metric-tile-label">Average Kills</span>
              <span className="metric-tile-value text-secondary-accent" style={{ fontSize: 20 }}>
                {selected.avgKills.toFixed(2)}
              </span>
            </div>
            <div className="metric-tile">
              <span className="metric-tile-label">Avg Damage</span>
              <span className="metric-tile-value" style={{ fontSize: 20 }}>
                {selected.avgDamage}
              </span>
            </div>
          </div>

          <div style={{ marginBottom: 14 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 12,
                marginBottom: 6,
              }}
            >
              <span className="text-variant">Kills Trend (Last 6 Matches)</span>
              <span className="mono text-muted">M-009 — M-014</span>
            </div>
            <LineChart
              labels={['M-009', 'M-010', 'M-011', 'M-012', 'M-013', 'M-014']}
              series={[{ name: selected.handle, color: '#4CD7F6', values: selected.trendSeries }]}
              height={130}
              yMax={6}
              yTicks={[0, 2, 4, 6]}
              ariaLabel={`${selected.handle} kills trend`}
            />
          </div>

          <h4 style={{ margin: '0 0 8px', fontSize: 12, color: 'var(--color-on-surface-variant)' }}>
            Match-by-Match Statistics (Sample)
          </h4>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Match</th>
                  <th>Map</th>
                  <th className="col-num">Kills</th>
                  <th className="col-num">Damage</th>
                  <th className="col-num">Place</th>
                </tr>
              </thead>
              <tbody>
                {selected.matchLog.map((log) => (
                  <tr key={log.matchId}>
                    <td className="mono text-primary-accent">{log.matchId}</td>
                    <td>{getMapById(log.mapId)?.name ?? log.mapId}</td>
                    <td className="col-num mono text-secondary-accent">{log.kills}</td>
                    <td className="col-num mono">{log.damage}</td>
                    <td className="col-num mono">#{log.placement}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Card>
        <div className="card-header" style={{ flexWrap: 'wrap' }}>
          <div>
            <h3 className="card-title">Player Comparison</h3>
            <p className="card-subtitle">Side-by-side statistical comparison and 6-match overlay</p>
          </div>
          <div className="row-wrap">
            <select
              className="select select--compact"
              value={compareA}
              onChange={(e) => setCompareA(e.target.value)}
              aria-label="Select first player to compare"
            >
              {DEMO_PLAYERS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.handle} ({p.teamTag})
                </option>
              ))}
            </select>
            <span className="mono text-muted" style={{ fontSize: 11 }}>
              vs
            </span>
            <select
              className="select select--compact"
              value={compareB}
              onChange={(e) => setCompareB(e.target.value)}
              aria-label="Select second player to compare"
            >
              {DEMO_PLAYERS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.handle} ({p.teamTag})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid-2-col">
          <div className="stack-md">
            {compareMetrics.map((m) => (
              <div key={m.label} className="stack-sm" style={{ gap: 5 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                  <span>{m.label}</span>
                  <span className="mono text-variant">
                    {m.a} vs {m.b}
                  </span>
                </div>
                <div
                  style={{
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: 'var(--color-surface-highest)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${Math.min(100, (m.a / m.max) * 100)}%`,
                      height: '100%',
                      backgroundColor: '#B4C5FF',
                    }}
                  />
                </div>
                <div
                  style={{
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: 'var(--color-surface-highest)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${Math.min(100, (m.b / m.max) * 100)}%`,
                      height: '100%',
                      backgroundColor: '#4CD7F6',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 12,
                marginBottom: 8,
              }}
            >
              <span>Kills Per Match Overlay (M-009 — M-014)</span>
              <span className="mono" style={{ fontSize: 11 }}>
                <span style={{ color: '#B4C5FF' }}>{playerA.handle}</span>{' '}
                <span style={{ color: '#4CD7F6' }}>{playerB.handle}</span>
              </span>
            </div>
            <LineChart
              labels={['M-009', 'M-010', 'M-011', 'M-012', 'M-013', 'M-014']}
              series={[
                { name: playerA.handle, color: '#B4C5FF', values: playerA.trendSeries },
                { name: playerB.handle, color: '#4CD7F6', values: playerB.trendSeries },
              ]}
              height={165}
              yMax={6}
              yTicks={[0, 2, 4, 6]}
              ariaLabel="Player comparison kills overlay chart"
            />
          </div>
        </div>
      </Card>
    </>
  );
}
