import {
  BarChart3,
  FileText,
  Map as MapIcon,
  Plus,
  Trophy,
  UserPlus,
  UserSearch,
  Users,
} from 'lucide-react';
import { getMapById } from '@bgmi/shared';
import {
  DASHBOARD_ACTIVITY_BARS,
  DASHBOARD_POINTS_DISTRIBUTION,
  DASHBOARD_TREND_SERIES,
  DEMO_RECENT_MATCHES,
  DEMO_TEAMS,
} from '../data/demoData';
import type { RouteId } from '../types/app';
import {
  ActivityStackedBars,
  LineChart,
  StackedColumnChart,
} from '../components/charts/Charts';
import { Badge, Button, Card, KpiCard } from '../components/ui';

export interface DashboardPageProps {
  readonly onNavigate: (target: RouteId | string) => void;
}

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const topTeams = DEMO_TEAMS.slice(0, 5);
  const maxPts = 450;

  return (
    <>
      <div className="page-header">
        <div className="page-header-copy">
          <h1 className="page-title">Welcome to BGMI Analyst HQ</h1>
          <p className="page-subtitle">
            Your competitive intelligence workspace. Showing illustrative sample data for UI preview.
          </p>
        </div>
      </div>

      <div className="row-wrap">
        <Button variant="primary" onClick={() => onNavigate('match-analysis')}>
          <BarChart3 size={15} aria-hidden="true" />
          <span>Create Match Analysis</span>
        </Button>
        <Button onClick={() => onNavigate('tournaments')}>
          <Plus size={15} aria-hidden="true" />
          <span>Add Tournament</span>
        </Button>
        <Button onClick={() => onNavigate('teams')}>
          <UserPlus size={15} aria-hidden="true" />
          <span>Add Team</span>
        </Button>
        <Button onClick={() => onNavigate('tactical-map')}>
          <MapIcon size={15} aria-hidden="true" />
          <span>Open Tactical Map</span>
        </Button>
      </div>

      <div className="grid-kpi-4">
        <KpiCard
          label="Total Tournaments Tracked"
          value={14}
          delta="2 active splits"
          deltaTone="secondary"
          icon={<Trophy size={16} />}
        />
        <KpiCard
          label="Total Teams Analyzed"
          value={48}
          delta="16 Tier-1 rosters"
          deltaTone="success"
          icon={<Users size={16} />}
        />
        <KpiCard
          label="Total Matches Analyzed"
          value={412}
          delta="+18 this week"
          deltaTone="success"
          icon={<BarChart3 size={16} />}
        />
        <KpiCard
          label="Total Players Tracked"
          value={196}
          delta="4.2 avg K/D"
          deltaTone="secondary"
          icon={<UserSearch size={16} />}
        />
      </div>

      <div className="grid-2-col">
        <Card>
          <div className="card-header">
            <div>
              <h3 className="card-title">Placement &amp; Points Trends</h3>
              <p className="card-subtitle">Matchday progression across 8 competitive blocks</p>
            </div>
            <div className="chart-legend">
              <span className="legend-item">
                <span className="legend-swatch" style={{ backgroundColor: '#2563EB' }} />
                Avg Total Points
              </span>
              <span className="legend-item">
                <span className="legend-swatch" style={{ backgroundColor: '#4CD7F6' }} />
                Placement Pts
              </span>
            </div>
          </div>
          <LineChart
            labels={DASHBOARD_TREND_SERIES.labels}
            series={[
              { name: 'Avg Total Points', color: '#2563EB', values: DASHBOARD_TREND_SERIES.avgTotal },
              { name: 'Placement Pts', color: '#4CD7F6', values: DASHBOARD_TREND_SERIES.placementPts },
            ]}
            ariaLabel="Placement and points trends line chart"
          />
          <div className="card-footer-meta">
            <span>
              Peak Matchday: <strong className="mono text-variant">22.4 pts (MD8)</strong>
            </span>
            <span>
              Avg Placement: <strong className="mono text-secondary-accent">#3.8</strong>
            </span>
          </div>
        </Card>

        <Card>
          <div className="card-header">
            <div>
              <h3 className="card-title">Team Performance Comparison</h3>
              <p className="card-subtitle">Placement vs. finish points (top 5 sample rosters)</p>
            </div>
            <div className="chart-legend">
              <span className="legend-item">
                <span className="legend-swatch" style={{ backgroundColor: '#2563EB' }} />
                Place
              </span>
              <span className="legend-item">
                <span className="legend-swatch" style={{ backgroundColor: '#4CD7F6' }} />
                Kills
              </span>
            </div>
          </div>
          <div className="stack-md">
            {topTeams.map((team, idx) => {
              const killPct = Math.round((team.totalKills / maxPts) * 100);
              const placePct = Math.round(((team.totalPoints - team.totalKills) / maxPts) * 100);
              const wwcdCount = Math.max(1, 4 - idx);
              return (
                <div key={team.id} className="stack-sm" style={{ gap: 6 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 12,
                      gap: 8,
                    }}
                  >
                    <span style={{ fontWeight: 500 }}>{team.name}</span>
                    <span className="mono text-muted">
                      {team.totalPoints} pts • {wwcdCount} WWCD
                    </span>
                  </div>
                  <div
                    style={{
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: 'var(--color-surface-highest)',
                      overflow: 'hidden',
                      display: 'flex',
                    }}
                  >
                    <div
                      style={{
                        width: `${placePct}%`,
                        backgroundColor: '#2563EB',
                      }}
                    />
                    <div
                      style={{
                        width: `${killPct}%`,
                        backgroundColor: '#4CD7F6',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="card-footer-meta mono">
            <span>0 pts</span>
            <span>225 pts</span>
            <span>450 pts</span>
          </div>
        </Card>
      </div>

      <div className="grid-2-col">
        <Card>
          <div className="card-header">
            <div>
              <h3 className="card-title">Points Distribution</h3>
              <p className="card-subtitle">Average points split by map (sample breakdown)</p>
            </div>
            <div className="chart-legend">
              <span className="legend-item">
                <span className="legend-swatch" style={{ backgroundColor: '#2563EB' }} />
                Placement
              </span>
              <span className="legend-item">
                <span className="legend-swatch" style={{ backgroundColor: '#4CD7F6' }} />
                Finishes
              </span>
              <span className="legend-item">
                <span className="legend-swatch" style={{ backgroundColor: '#4EDEA3' }} />
                WWCD Share*
              </span>
            </div>
          </div>
          <StackedColumnChart data={DASHBOARD_POINTS_DISTRIBUTION} />
          <p className="chart-footnote">
            *Official 10-point BGMI scoring folds WWCD into Placement (10 pts for #1). Separated
            visually here to show illustrative #1-finish contribution.
          </p>
          <div className="card-footer-meta">
            <span>
              Finish Share: <strong className="mono text-secondary-accent">47.1% of total pts</strong>
            </span>
            <span>
              Top Map: <strong className="mono text-variant">Erangel (19.6)</strong>
            </span>
          </div>
        </Card>

        <Card>
          <div className="card-header">
            <div>
              <h3 className="card-title">Match Activity</h3>
              <p className="card-subtitle">Matches logged per day (last 10 sample days)</p>
            </div>
            <div className="chart-legend">
              <span className="legend-item">
                <span className="legend-swatch" style={{ backgroundColor: '#2563EB' }} />
                Official
              </span>
              <span className="legend-item">
                <span className="legend-swatch" style={{ backgroundColor: '#4CD7F6' }} />
                Scrims
              </span>
            </div>
          </div>
          <ActivityStackedBars data={DASHBOARD_ACTIVITY_BARS} />
          <div className="card-footer-meta">
            <span>
              10-Day Volume: <strong className="mono text-variant">75 matches</strong>
            </span>
            <span>
              Peak Day: <strong className="mono text-secondary-accent">11 (Dec 17)</strong>
            </span>
          </div>
        </Card>
      </div>

      <div className="grid-dashboard-bottom">
        <Card flush>
          <div className="card-header" style={{ padding: '16px 20px', marginBottom: 0 }}>
            <h3 className="card-title">Recent Match Analysis</h3>
            <Button variant="link" onClick={() => onNavigate('match-analysis')}>
              View all matches
            </Button>
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Match #</th>
                  <th>Tournament</th>
                  <th>Map</th>
                  <th>Team Analyzed</th>
                  <th>Match Date</th>
                  <th>Placement</th>
                  <th className="col-num">Kills</th>
                  <th className="col-num">Points</th>
                </tr>
              </thead>
              <tbody>
                {DEMO_RECENT_MATCHES.map((row) => (
                  <tr
                    key={row.matchId}
                    className="is-clickable"
                    onClick={() => onNavigate('match-analysis')}
                  >
                    <td className="mono text-primary-accent">{row.matchId}</td>
                    <td>{row.tournament}</td>
                    <td>{getMapById(row.mapId)?.name ?? row.mapId}</td>
                    <td style={{ fontWeight: 600 }}>{row.teamName}</td>
                    <td className="text-muted">{row.matchDate}</td>
                    <td>
                      <Badge
                        tone={
                          row.placement === 1
                            ? 'success'
                            : row.placement <= 3
                              ? 'warning'
                              : 'neutral'
                        }
                      >
                        {row.placement === 1 ? '#1 WWCD' : `#${row.placement} Place`}
                      </Badge>
                    </td>
                    <td className="col-num mono">{row.kills}</td>
                    <td className="col-num mono" style={{ fontWeight: 600 }}>
                      {row.totalPts}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <div className="card-header">
            <h3 className="card-title">Recent Activity</h3>
            <span className="mono text-muted" style={{ fontSize: 11 }}>
              Sample Log
            </span>
          </div>

          <div className="activity-section-label">Recently Analyzed Matches</div>
          <button
            type="button"
            className="activity-item"
            onClick={() => onNavigate('match-analysis')}
          >
            <span className="activity-item-title">
              <BarChart3 size={13} className="text-muted" />
              <span>M-048 Erangel • Apex Vanguard</span>
            </span>
            <span className="activity-item-time">18m ago</span>
          </button>
          <button
            type="button"
            className="activity-item"
            onClick={() => onNavigate('match-analysis')}
          >
            <span className="activity-item-title">
              <BarChart3 size={13} className="text-muted" />
              <span>M-047 Miramar • Nova Pulse</span>
            </span>
            <span className="activity-item-time">1h ago</span>
          </button>

          <div className="activity-section-label">Recently Updated Teams</div>
          <button type="button" className="activity-item" onClick={() => onNavigate('teams')}>
            <span className="activity-item-title">
              <Users size={13} className="text-muted" />
              <span>Nova Pulse — Drop spot tags</span>
            </span>
            <span className="activity-item-time">2h ago</span>
          </button>
          <button type="button" className="activity-item" onClick={() => onNavigate('teams')}>
            <span className="activity-item-title">
              <Users size={13} className="text-muted" />
              <span>Ironclad Nine — Roster roles</span>
            </span>
            <span className="activity-item-time">5h ago</span>
          </button>

          <div className="activity-section-label">Recent Reports</div>
          <button type="button" className="activity-item" onClick={() => onNavigate('reports')}>
            <span className="activity-item-title">
              <FileText size={13} className="text-muted" />
              <span>Week 2 Zone Shift Brief</span>
            </span>
            <span className="activity-item-time">Dec 18</span>
          </button>
          <button type="button" className="activity-item" onClick={() => onNavigate('reports')}>
            <span className="activity-item-title">
              <FileText size={13} className="text-muted" />
              <span>Erangel Pochinki Fight Audit</span>
            </span>
            <span className="activity-item-time">Dec 16</span>
          </button>
        </Card>
      </div>
    </>
  );
}
