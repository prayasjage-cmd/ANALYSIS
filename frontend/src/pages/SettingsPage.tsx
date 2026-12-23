import { useState } from 'react';
import { Database, Info, Palette, RefreshCw, Save, SlidersHorizontal } from 'lucide-react';
import { APP_NAME, type MapId } from '@bgmi/shared';
import { CANONICAL_MAPS, DEMO_MAP_DIMENSIONS } from '../data/demoData';
import type { SystemRuntimeState } from '../hooks/useSystemStatus';
import { Badge, Button, Card, Modal, NoticeBanner } from '../components/ui';

export interface SettingsPageProps {
  readonly systemState: SystemRuntimeState;
  readonly onRetrySystemStatus: () => void;
}

export function SettingsPage({ systemState, onRetrySystemStatus }: SettingsPageProps) {
  const [defaultScoring, setDefaultScoring] = useState('10-point');
  const [defaultMap, setDefaultMap] = useState<MapId>('erangel');
  const [autoCalc, setAutoCalc] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(true);
  const [compactRows, setCompactRows] = useState(true);
  const [notice, setNotice] = useState<{ title: string; body: string } | null>(null);

  const mapsFromApi = systemState.mapCatalog?.maps ?? CANONICAL_MAPS;
  const dbInfo = systemState.systemInfo?.database;

  return (
    <>
      <div className="page-header">
        <div className="page-header-copy">
          <h1 className="page-title">Workspace Settings</h1>
          <p className="page-subtitle">
            Inspect live local runtime status, canonical map catalog, and UI preferences.
          </p>
        </div>
        <div className="page-actions">
          <Badge>Local Config</Badge>
          <Button
            variant="primary"
            onClick={() =>
              setNotice({
                title: 'Save Preferences (Deferred)',
                body: 'Backend persistence for user preferences is not part of Phase 2. Changes made here apply only to your current UI preview session.',
              })
            }
          >
            <Save size={14} aria-hidden="true" />
            <span>Save Preferences</span>
          </Button>
        </div>
      </div>

      <div className="grid-settings-layout">
        <div className="stack-md">
          <Card>
            <div className="card-header">
              <h3 className="card-title">General Preferences</h3>
              <SlidersHorizontal size={16} className="text-muted" aria-hidden="true" />
            </div>
            <div className="stack-md">
              <div className="field">
                <label className="field-label" htmlFor="st-scoring">
                  Default Scoring System
                </label>
                <select
                  id="st-scoring"
                  className="select"
                  value={defaultScoring}
                  onChange={(e) => setDefaultScoring(e.target.value)}
                >
                  <option value="10-point">10-Point BGMI Official (WWCD = 10)</option>
                  <option value="custom">Custom Ruleset (Future Phase)</option>
                </select>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="st-map">
                  Default Tactical Map
                </label>
                <select
                  id="st-map"
                  className="select"
                  value={defaultMap}
                  onChange={(e) => setDefaultMap(e.target.value as MapId)}
                >
                  {mapsFromApi.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({DEMO_MAP_DIMENSIONS[m.id]})
                    </option>
                  ))}
                </select>
              </div>
              <label className="checkbox-row">
                <span>Auto-calculate match total points from placement and kills</span>
                <input
                  type="checkbox"
                  checked={autoCalc}
                  onChange={(e) => setAutoCalc(e.target.checked)}
                />
              </label>
              <label className="checkbox-row">
                <span>Confirm before removing match or marker records</span>
                <input
                  type="checkbox"
                  checked={confirmDelete}
                  onChange={(e) => setConfirmDelete(e.target.checked)}
                />
              </label>
            </div>
          </Card>

          <Card>
            <div className="card-header">
              <h3 className="card-title">Theme Preferences</h3>
              <Palette size={16} className="text-secondary-accent" aria-hidden="true" />
            </div>
            <div className="stack-md">
              <div className="field">
                <label className="field-label" htmlFor="st-polarity">
                  Interface Polarity
                </label>
                <select id="st-polarity" className="select" disabled value="dark">
                  <option value="dark">Dark Esports Analytics (Default)</option>
                </select>
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: 12,
                  borderRadius: 'var(--radius-default)',
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-surface-lowest)',
                }}
              >
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>Active Accent Palette</div>
                  <div className="text-muted" style={{ fontSize: 11 }}>
                    Electric Blue (#2563EB) • Cyan Highlight (#4CD7F6)
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <span
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: 4,
                      backgroundColor: '#2563EB',
                      display: 'inline-block',
                    }}
                  />
                  <span
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: 4,
                      backgroundColor: '#4CD7F6',
                      display: 'inline-block',
                    }}
                  />
                </div>
              </div>
              <label className="checkbox-row">
                <span>Use compact table row density across reports (preview toggle)</span>
                <input
                  type="checkbox"
                  checked={compactRows}
                  onChange={(e) => setCompactRows(e.target.checked)}
                />
              </label>
            </div>
          </Card>

          <Card>
            <div className="card-header">
              <h3 className="card-title">Application Information</h3>
              <Info size={16} className="text-muted" aria-hidden="true" />
            </div>
            <div className="field-grid-2">
              <div>
                <div className="text-muted" style={{ fontSize: 11 }}>
                  Application
                </div>
                <div style={{ fontWeight: 600 }}>{systemState.systemInfo?.appName ?? APP_NAME}</div>
              </div>
              <div>
                <div className="text-muted" style={{ fontSize: 11 }}>
                  API Version
                </div>
                <div className="mono text-secondary-accent">
                  {systemState.systemInfo?.apiVersion ?? 'unavailable'}
                </div>
              </div>
              <div>
                <div className="text-muted" style={{ fontSize: 11 }}>
                  Node.js Runtime
                </div>
                <div className="mono">{systemState.systemInfo?.nodeVersion ?? 'unavailable'}</div>
              </div>
              <div>
                <div className="text-muted" style={{ fontSize: 11 }}>
                  Database Engine
                </div>
                <div className="mono text-success">
                  {dbInfo ? `${dbInfo.driver} (${dbInfo.status})` : 'unavailable'}
                </div>
              </div>
            </div>
          </Card>
        </div>

        <div className="stack-md">
          <Card>
            <div className="card-header">
              <h3 className="card-title">Local Data Storage</h3>
              <Badge tone={systemState.status === 'connected' ? 'success' : 'error'}>
                {systemState.status === 'connected' ? 'Offline / Local-First' : 'API Disconnected'}
              </Badge>
            </div>
            <p className="card-subtitle" style={{ marginBottom: 14 }}>
              Phase 1 backend runs locally on <code>127.0.0.1</code> with no cloud sync. Domain
              tables are not yet created; live driver metadata is read from{' '}
              <code>/api/system/info</code>.
            </p>
            <div className="field-grid-3">
              <div className="metric-tile">
                <span className="metric-tile-label">SQLite Driver</span>
                <span className="metric-tile-value">{dbInfo?.driver ?? 'unknown'}</span>
              </div>
              <div className="metric-tile">
                <span className="metric-tile-label">SQLite Version</span>
                <span className="metric-tile-value text-primary-accent">
                  {dbInfo?.sqliteVersion ?? 'n/a'}
                </span>
              </div>
              <div className="metric-tile">
                <span className="metric-tile-label">API Status</span>
                <span className="metric-tile-value text-success">{systemState.status}</span>
              </div>
            </div>
            {systemState.status === 'error' && (
              <div style={{ marginTop: 12 }}>
                <Button size="sm" onClick={onRetrySystemStatus}>
                  <RefreshCw size={13} aria-hidden="true" />
                  <span>Retry Backend Connection</span>
                </Button>
              </div>
            )}
          </Card>

          <Card>
            <div className="card-header">
              <h3 className="card-title">Backup &amp; Restore</h3>
              <Database size={16} className="text-muted" aria-hidden="true" />
            </div>
            <p className="card-subtitle" style={{ marginBottom: 14 }}>
              Local SQLite snapshot creation and restore workflows are deferred to the database
              phase.
            </p>
            <div className="row-wrap">
              <Button
                onClick={() =>
                  setNotice({
                    title: 'Create Local Backup (Deferred)',
                    body: 'Database backup snapshots will be enabled after the application schema and migrations are implemented.',
                  })
                }
              >
                Create Local Backup
              </Button>
              <Button
                onClick={() =>
                  setNotice({
                    title: 'Restore Snapshot (Deferred)',
                    body: 'Restoring SQLite snapshots is deferred to the database phase.',
                  })
                }
              >
                Restore Snapshot
              </Button>
            </div>
          </Card>

          <Card>
            <div className="card-header">
              <h3 className="card-title">Map Asset Management</h3>
              <Button
                variant="link"
                onClick={() =>
                  setNotice({
                    title: 'Verify Map Assets (Deferred)',
                    body: `All ${mapsFromApi.length} canonical maps are loaded from /api/maps/catalog. Binary map image verification is deferred until local map uploads are implemented.`,
                  })
                }
              >
                Verify All
              </Button>
            </div>
            <div className="stack-sm">
              {mapsFromApi.map((mapEntry) => (
                <div
                  key={mapEntry.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 0',
                    borderBottom: '1px solid var(--color-border-subtle)',
                    fontSize: 13,
                  }}
                >
                  <span>
                    <strong>{mapEntry.name}</strong>
                    {!mapEntry.isCustom && (
                      <>
                        {' '}
                        <span className="mono text-muted" style={{ fontSize: 11 }}>
                          {DEMO_MAP_DIMENSIONS[mapEntry.id]}
                        </span>
                      </>
                    )}
                  </span>
                  <Badge tone="secondary">Catalog Only</Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {notice && (
        <Modal
          title={notice.title}
          onClose={() => setNotice(null)}
          footer={
            <Button variant="secondary" size="sm" onClick={() => setNotice(null)}>
              Close
            </Button>
          }
        >
          <NoticeBanner>{notice.body}</NoticeBanner>
        </Modal>
      )}
    </>
  );
}
