import { useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { getMapById, type MapId } from '@bgmi/shared';
import {
  CANONICAL_MAPS,
  DEMO_INITIAL_EVENTS,
  DEMO_TOURNAMENTS,
  DEMO_WORKBENCH_LOBBY,
} from '../data/demoData';
import type { DemoMatchRow } from '../types/app';
import { Badge, Button, Card, KpiCard, Modal, NoticeBanner } from '../components/ui';

function calcPlacementPoints(placement: number): number {
  const table: Record<number, number> = {
    1: 10,
    2: 6,
    3: 5,
    4: 4,
    5: 3,
    6: 2,
    7: 1,
    8: 1,
  };
  return table[placement] ?? 0;
}

export function MatchAnalysisPage() {
  const [tournament, setTournament] = useState(DEMO_TOURNAMENTS[0]?.name ?? '');
  const [matchNumber, setMatchNumber] = useState('14');
  const [mapId, setMapId] = useState<MapId>('erangel');
  const [matchDate, setMatchDate] = useState('2026-12-19');
  const [analysisDate, setAnalysisDate] = useState('2026-12-19');
  const [selectedTeamTag, setSelectedTeamTag] = useState('AVG');
  const [placement, setPlacement] = useState(2);
  const [kills, setKills] = useState(11);
  const [events, setEvents] = useState<readonly { time: string; text: string; phase: string }[]>(
    DEMO_INITIAL_EVENTS,
  );
  const [eventTime, setEventTime] = useState('14:20');
  const [eventText, setEventText] = useState('');
  const [saveNoticeOpen, setSaveNoticeOpen] = useState(false);

  const formattedMatchId = `M-${matchNumber.replace(/\D/g, '').padStart(3, '0') || '001'}`;
  const placePts = calcPlacementPoints(placement);
  const totalPts = placePts + Math.max(0, kills);
  const focusedTeam =
    DEMO_WORKBENCH_LOBBY.find((row) => row.teamTag === selectedTeamTag) ?? DEMO_WORKBENCH_LOBBY[1]!;

  const loadRow = (row: DemoMatchRow) => {
    setSelectedTeamTag(row.teamTag);
    setPlacement(row.placement);
    setKills(row.kills);
  };

  const handleAddEvent = () => {
    const trimmed = eventText.trim();
    if (!trimmed) return;
    setEvents((prev) => [...prev, { time: eventTime || '00:00', text: trimmed, phase: 'Note' }]);
    setEventText('');
  };

  const handleReset = () => {
    setMatchNumber('15');
    setMapId('erangel');
    setPlacement(1);
    setKills(0);
    setEvents([]);
  };

  return (
    <>
      <div className="page-header">
        <div className="page-header-copy">
          <div className="page-title-row">
            <h1 className="page-title">Match Analysis Workbench</h1>
            <Badge>Active Entry</Badge>
          </div>
          <p className="page-subtitle">
            Log match metadata, record placement and eliminations, and review lobby standings. No
            compulsory field notes or map dimensions.
          </p>
        </div>
        <div className="page-actions">
          <Button onClick={handleReset}>
            <RotateCcw size={14} aria-hidden="true" />
            <span>New Match</span>
          </Button>
          <Button variant="primary" onClick={() => setSaveNoticeOpen(true)}>
            <Save size={14} aria-hidden="true" />
            <span>Save Analysis</span>
          </Button>
        </div>
      </div>

      <div className="grid-match-workbench">
        <div className="stack-md">
          <Card>
            <div className="card-header">
              <h3 className="card-title">Match Identification</h3>
              <span className="mono text-primary-accent" style={{ fontSize: 12 }}>
                {formattedMatchId}
              </span>
            </div>
            <div className="stack-md">
              <div className="field">
                <label className="field-label" htmlFor="ma-tournament">
                  Tournament
                </label>
                <select
                  id="ma-tournament"
                  className="select"
                  value={tournament}
                  onChange={(e) => setTournament(e.target.value)}
                >
                  {DEMO_TOURNAMENTS.map((t) => (
                    <option key={t.id} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field-grid-2">
                <div className="field">
                  <label className="field-label" htmlFor="ma-number">
                    Match Number
                  </label>
                  <input
                    id="ma-number"
                    type="number"
                    min={1}
                    className="input mono"
                    value={matchNumber}
                    onChange={(e) => setMatchNumber(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="ma-map">
                    Map
                  </label>
                  <select
                    id="ma-map"
                    className="select"
                    value={mapId}
                    onChange={(e) => setMapId(e.target.value as MapId)}
                  >
                    {CANONICAL_MAPS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="field-grid-2">
                <div className="field">
                  <label className="field-label" htmlFor="ma-date">
                    Match Date
                  </label>
                  <input
                    id="ma-date"
                    type="date"
                    className="input"
                    value={matchDate}
                    onChange={(e) => setMatchDate(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="ma-analysis-date">
                    Analysis Date
                  </label>
                  <input
                    id="ma-analysis-date"
                    type="date"
                    className="input"
                    value={analysisDate}
                    onChange={(e) => setAnalysisDate(e.target.value)}
                  />
                </div>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="ma-team">
                  Team Analyzed
                </label>
                <select
                  id="ma-team"
                  className="select"
                  value={selectedTeamTag}
                  onChange={(e) => setSelectedTeamTag(e.target.value)}
                >
                  {DEMO_WORKBENCH_LOBBY.map((row) => (
                    <option key={row.teamTag} value={row.teamTag}>
                      {row.teamName} ({row.teamTag})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </Card>

          <Card>
            <div className="card-header">
              <h3 className="card-title">Placement, Kills &amp; Points</h3>
              <span className="mono text-muted" style={{ fontSize: 11 }}>
                10-PT SYSTEM
              </span>
            </div>
            <div className="field-grid-3">
              <div className="field">
                <label className="field-label" htmlFor="ma-placement">
                  Placement
                </label>
                <input
                  id="ma-placement"
                  type="number"
                  min={1}
                  max={25}
                  className="input mono"
                  value={placement}
                  onChange={(e) => setPlacement(Math.max(1, Number(e.target.value) || 1))}
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="ma-kills">
                  Kills
                </label>
                <input
                  id="ma-kills"
                  type="number"
                  min={0}
                  max={40}
                  className="input mono"
                  value={kills}
                  onChange={(e) => setKills(Math.max(0, Number(e.target.value) || 0))}
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="ma-total">
                  Total Points
                </label>
                <input
                  id="ma-total"
                  type="text"
                  readOnly
                  className="input mono text-primary-accent"
                  value={totalPts}
                />
              </div>
            </div>
            <div className="card-footer-meta">
              <span>Score Breakdown</span>
              <span className="mono text-secondary-accent">
                {placePts} placement + {kills} kill pts
              </span>
            </div>
          </Card>

          <Card>
            <div className="card-header">
              <h3 className="card-title">Match Event Summary</h3>
              <span className="mono text-muted" style={{ fontSize: 11 }}>
                {events.length} events (in-memory preview)
              </span>
            </div>
            <div className="stack-sm">
              {events.map((ev, idx) => (
                <div
                  key={`${ev.time}-${idx}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '6px 0',
                    borderBottom:
                      idx < events.length - 1 ? '1px solid var(--color-border-subtle)' : 'none',
                    fontSize: 12,
                  }}
                >
                  <span className="mono text-secondary-accent">{ev.time}</span>
                  <span style={{ flex: 1 }}>{ev.text}</span>
                  <span className="text-muted">{ev.phase}</span>
                </div>
              ))}
              {events.length === 0 && (
                <p className="text-muted" style={{ fontSize: 12, margin: '4px 0' }}>
                  No events in current session preview.
                </p>
              )}
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <input
                  type="text"
                  className="input mono"
                  style={{ width: 78, flexShrink: 0 }}
                  value={eventTime}
                  onChange={(e) => setEventTime(e.target.value)}
                  aria-label="Event timestamp"
                />
                <input
                  type="text"
                  className="input"
                  value={eventText}
                  onChange={(e) => setEventText(e.target.value)}
                  placeholder="Add fight or rotation note..."
                  aria-label="Event description"
                />
                <Button onClick={handleAddEvent}>Add</Button>
              </div>
            </div>
          </Card>
        </div>

        <div className="stack-md">
          <div className="grid-kpi-4">
            <KpiCard
              label="Focus Team"
              value={focusedTeam.teamName.split(' ')[0] ?? focusedTeam.teamTag}
              delta={`${getMapById(mapId)?.name ?? mapId} • ${formattedMatchId}`}
              deltaTone="secondary"
            />
            <KpiCard
              label="Placement"
              value={`#${placement}`}
              delta={`${placePts} place pts`}
              deltaTone="muted"
              valueClassName="text-success"
            />
            <KpiCard
              label="Eliminations"
              value={kills}
              delta="1 pt / kill"
              deltaTone="muted"
            />
            <KpiCard
              label="Total Score"
              value={totalPts}
              delta={`Lobby #${placement}`}
              deltaTone="secondary"
              valueClassName="text-primary-accent"
            />
          </div>

          <Card flush>
            <div className="card-header" style={{ padding: '16px 20px', marginBottom: 0 }}>
              <div>
                <h3 className="card-title">Match Results Table</h3>
                <p className="card-subtitle">
                  Click any sample squad row to load into the Focus Team editor
                </p>
              </div>
              <span className="mono text-muted" style={{ fontSize: 12 }}>
                {DEMO_WORKBENCH_LOBBY.length} squads shown
              </span>
            </div>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Place</th>
                    <th>Team</th>
                    <th>Outcome</th>
                    <th className="col-num">Place Pts</th>
                    <th className="col-num">Kills</th>
                    <th className="col-num">Total Pts</th>
                  </tr>
                </thead>
                <tbody>
                  {DEMO_WORKBENCH_LOBBY.map((row) => {
                    const active = row.teamTag === selectedTeamTag;
                    return (
                      <tr
                        key={row.teamTag}
                        className={`is-clickable ${active ? 'is-selected' : ''}`}
                        onClick={() => loadRow(row)}
                      >
                        <td
                          className={`mono ${row.placement === 1 ? 'text-success' : 'text-variant'}`}
                        >
                          #{row.placement}
                        </td>
                        <td>
                          <span style={{ fontWeight: 600 }}>{row.teamName}</span>{' '}
                          {active && <Badge tone="primary">Focus</Badge>}
                        </td>
                        <td>
                          <Badge
                            tone={
                              row.placement === 1
                                ? 'success'
                                : row.placement <= 4
                                  ? 'neutral'
                                  : 'neutral'
                            }
                          >
                            {row.placement === 1
                              ? 'WWCD'
                              : row.placement <= 4
                                ? 'Top 4'
                                : row.placement <= 8
                                  ? 'Top 8'
                                  : 'Early Exit'}
                          </Badge>
                        </td>
                        <td className="col-num mono">{row.placePts}</td>
                        <td className="col-num mono">{row.kills}</td>
                        <td className="col-num mono text-primary-accent" style={{ fontWeight: 600 }}>
                          {row.totalPts}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>

      {saveNoticeOpen && (
        <Modal
          title="Save Analysis (Deferred)"
          onClose={() => setSaveNoticeOpen(false)}
          footer={
            <Button variant="secondary" size="sm" onClick={() => setSaveNoticeOpen(false)}>
              Close
            </Button>
          }
        >
          <NoticeBanner>
            Phase 2 is UI integration only. Match calculations ({formattedMatchId}: {placePts}{' '}
            placement + {kills} kill = {totalPts} pts) run locally in browser state and are{' '}
            <strong>not saved to SQLite yet</strong>.
          </NoticeBanner>
        </Modal>
      )}
    </>
  );
}
