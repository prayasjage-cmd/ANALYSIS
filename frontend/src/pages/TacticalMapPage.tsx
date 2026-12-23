import { useState } from 'react';
import { Crosshair, MapPin, Minus, Maximize2, Plus, Skull, Swords } from 'lucide-react';
import { getMapById, type MapId } from '@bgmi/shared';
import {
  CANONICAL_MAPS,
  DEMO_MAP_DIMENSIONS,
  DEMO_MAP_MARKERS,
  DEMO_TEAMS,
} from '../data/demoData';
import { Badge, Button, Card, NoticeBanner } from '../components/ui';

type ToolMode = 'Inspect' | 'Drop' | 'Fight' | 'Death' | 'Location';

export function TacticalMapPage() {
  const [mapId, setMapId] = useState<MapId>('erangel');
  const [teamTag, setTeamTag] = useState('AVG');
  const [showPaths, setShowPaths] = useState(true);
  const [showZones, setShowZones] = useState(true);
  const [showPois, setShowPois] = useState(true);
  const [tool, setTool] = useState<ToolMode>('Inspect');
  const [zoom, setZoom] = useState(100);
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(null);

  const activeMap = getMapById(mapId);
  const activeDims = DEMO_MAP_DIMENSIONS[mapId];
  const selectedMarker = DEMO_MAP_MARKERS.find((m) => m.id === selectedMarkerId) ?? null;

  const scale = zoom / 100;

  return (
    <>
      <div className="map-toolbar">
        <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
          <div className="row-wrap">
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
              <span className="text-muted">Map</span>
              <select
                className="select select--compact"
                value={mapId}
                onChange={(e) => setMapId(e.target.value as MapId)}
                aria-label="Select tactical map"
              >
                {CANONICAL_MAPS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
              <span className="text-muted">Team</span>
              <select
                className="select select--compact"
                value={teamTag}
                onChange={(e) => setTeamTag(e.target.value)}
                aria-label="Select team overlay"
              >
                {DEMO_TEAMS.map((t) => (
                  <option key={t.id} value={t.tag}>
                    {t.name} ({t.tag})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="pill-group" role="group" aria-label="Toggle map layers">
            <button
              type="button"
              className={`pill ${showPaths ? 'pill--active' : ''}`}
              aria-pressed={showPaths}
              onClick={() => setShowPaths((v) => !v)}
            >
              Paths
            </button>
            <button
              type="button"
              className={`pill ${showZones ? 'pill--active' : ''}`}
              aria-pressed={showZones}
              onClick={() => setShowZones((v) => !v)}
            >
              Zones
            </button>
            <button
              type="button"
              className={`pill ${showPois ? 'pill--active' : ''}`}
              aria-pressed={showPois}
              onClick={() => setShowPois((v) => !v)}
            >
              POIs
            </button>
          </div>
        </div>

        <div className="row-wrap">
          <span className="text-muted" style={{ fontSize: 12 }}>
            Tool preview:
          </span>
          {(['Inspect', 'Drop', 'Fight', 'Death', 'Location'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              className={`pill ${tool === mode ? 'pill--active' : ''}`}
              aria-pressed={tool === mode}
              onClick={() => setTool(mode)}
            >
              {mode === 'Inspect' && <Crosshair size={12} style={{ marginRight: 5 }} />}
              {mode === 'Drop' && <MapPin size={12} style={{ marginRight: 5 }} />}
              {mode === 'Fight' && <Swords size={12} style={{ marginRight: 5 }} />}
              {mode === 'Death' && <Skull size={12} style={{ marginRight: 5 }} />}
              {mode === 'Location' && <MapPin size={12} style={{ marginRight: 5 }} />}
              {mode}
            </button>
          ))}
        </div>
      </div>

      <NoticeBanner>
        <strong>UI Preview Only:</strong> Using local vector silhouette (no external map tiles or
        APIs). Interactive pin placement, route drawing, map asset upload, and saving are deferred
        to later tactical-map phases.
      </NoticeBanner>

      <div className="grid-tactical-layout">
        <div className="map-canvas-shell">
          <div className="map-overlay-tag">
            <strong>{activeMap?.name ?? mapId}</strong>
            <span className="mono text-secondary-accent" style={{ fontSize: 11 }}>
              {activeDims}
            </span>
            <span className="text-muted" style={{ fontSize: 11 }}>
              Mode: {tool}
            </span>
          </div>

          <div className="map-zoom-controls" aria-label="Map zoom controls">
            <Button
              variant="ghost"
              size="sm"
              aria-label="Zoom out"
              onClick={() => setZoom((z) => Math.max(75, z - 25))}
            >
              <Minus size={14} />
            </Button>
            <span className="map-zoom-value">{zoom}%</span>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Zoom in"
              onClick={() => setZoom((z) => Math.min(175, z + 25))}
            >
              <Plus size={14} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Reset zoom"
              onClick={() => setZoom(100)}
            >
              <Maximize2 size={13} />
            </Button>
          </div>

          <svg
            viewBox="0 0 1000 720"
            style={{
              width: '100%',
              height: 'auto',
              display: 'block',
              transform: `scale(${scale})`,
              transformOrigin: 'center center',
              transition: 'transform 140ms ease-out',
            }}
            role="img"
            aria-label={`${activeMap?.name ?? mapId} local tactical vector preview`}
          >
            <rect width="1000" height="720" fill="#0B131E" />

            {/* Tactical grid */}
            <g stroke="#434655" strokeOpacity="0.28" strokeWidth="1">
              {[125, 250, 375, 500, 625, 750, 875].map((x) => (
                <line key={`vx-${x}`} x1={x} y1={0} x2={x} y2={720} />
              ))}
              {[90, 180, 270, 360, 450, 540, 630].map((y) => (
                <line key={`hy-${y}`} x1={0} y1={y} x2={1000} y2={y} />
              ))}
            </g>

            {/* Vector terrain silhouette */}
            <g>
              {mapId === 'erangel' ? (
                <>
                  <path
                    d="M 110,95 L 280,65 L 490,78 L 710,70 L 875,115 L 910,285 L 860,460 L 760,520 L 580,505 L 420,525 L 250,495 L 145,440 L 95,280 Z"
                    fill="#18222B"
                    stroke="#2C3C4A"
                    strokeWidth="2"
                  />
                  <path
                    d="M 275,565 L 495,550 L 665,575 L 705,645 L 540,675 L 320,660 Z"
                    fill="#18222B"
                    stroke="#2C3C4A"
                    strokeWidth="2"
                  />
                  <path
                    d="M 210,160 C 310,130 430,150 510,205 C 570,250 520,340 420,355 C 300,370 190,295 210,160 Z"
                    fill="#1D2832"
                    stroke="#263440"
                    strokeWidth="1.2"
                  />
                  <line x1="340" y1="510" x2="350" y2="565" stroke="#434655" strokeWidth="6" />
                  <line x1="595" y1="505" x2="585" y2="565" stroke="#434655" strokeWidth="6" />
                </>
              ) : (
                <g>
                  <rect
                    x="130"
                    y="90"
                    width="740"
                    height="540"
                    rx="14"
                    fill="#151E27"
                    stroke="#2C3C4A"
                    strokeWidth="2"
                    strokeDasharray="8 6"
                  />
                  <text
                    x="500"
                    y="360"
                    textAnchor="middle"
                    fill="#8D90A0"
                    fontSize="16"
                    fontFamily="var(--font-mono)"
                  >
                    {activeMap?.name.toUpperCase()} — LOCAL MAP ASSET DEFERRED
                  </text>
                  <text
                    x="500"
                    y="386"
                    textAnchor="middle"
                    fill="#64748B"
                    fontSize="12"
                  >
                    Upload support arrives in the Tactical Map phase (no external tiles)
                  </text>
                </g>
              )}
            </g>

            {/* POIs */}
            {showPois && mapId === 'erangel' && (
              <g fill="#C3C6D7" fontSize="11" fontFamily="var(--font-sans)">
                <text x="195" y="185">• Georgopol</text>
                <text x="390" y="255">• School</text>
                <text x="458" y="228">• Rozhok</text>
                <text x="720" y="210">• Yasnaya</text>
                <text x="320" y="382">• Pochinki</text>
                <text x="720" y="425">• Mylta</text>
                <text x="455" y="618">• Military Base</text>
              </g>
            )}

            {/* Safe zones */}
            {showZones && (
              <g>
                <circle
                  cx="515"
                  cy="275"
                  r="195"
                  fill="rgba(180,197,255,0.03)"
                  stroke="#B4C5FF"
                  strokeWidth="1.5"
                  strokeDasharray="6 6"
                />
                <circle
                  cx="545"
                  cy="296"
                  r="92"
                  fill="rgba(76,215,246,0.06)"
                  stroke="#4CD7F6"
                  strokeWidth="2"
                />
                <text
                  x="545"
                  y="194"
                  textAnchor="middle"
                  fill="#4CD7F6"
                  fontSize="10"
                  fontFamily="var(--font-mono)"
                >
                  SAFE ZONE P6
                </text>
              </g>
            )}

            {/* Sample rotation path */}
            {showPaths && (
              <polyline
                fill="none"
                stroke="#4CD7F6"
                strokeWidth="2"
                strokeDasharray="6 4"
                points={DEMO_MAP_MARKERS.map((m) => `${m.x},${m.y}`).join(' ')}
              />
            )}

            {/* Illustrative markers */}
            {DEMO_MAP_MARKERS.map((marker) => {
              const color =
                marker.type === 'Drop'
                  ? '#4CD7F6'
                  : marker.type === 'Fight'
                    ? '#FFB95F'
                    : marker.type === 'Death'
                      ? '#FFB3AD'
                      : '#4EDEA3';
              const isSelected = marker.id === selectedMarkerId;
              return (
                <g
                  key={marker.id}
                  style={{ cursor: 'pointer' }}
                  onClick={() => setSelectedMarkerId(marker.id)}
                >
                  {isSelected && (
                    <circle cx={marker.x} cy={marker.y} r="14" fill="none" stroke={color} strokeWidth="1.5" />
                  )}
                  <circle cx={marker.x} cy={marker.y} r="7" fill={color} stroke="#0B0E13" strokeWidth="2" />
                  <text
                    x={marker.x + 12}
                    y={marker.y + 4}
                    fill="#E1E2E9"
                    fontSize="11"
                    fontWeight={isSelected ? '600' : '400'}
                  >
                    {marker.label}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="map-bottom-hint">
            {selectedMarker
              ? `Selected: ${selectedMarker.type} — ${selectedMarker.label}`
              : 'Click any sample marker to inspect • Placement editing deferred'}
          </div>
        </div>

        <div className="stack-md">
          <Card compact>
            <div className="card-header" style={{ marginBottom: 12 }}>
              <h3 className="card-title">Event List</h3>
              <span className="mono text-muted" style={{ fontSize: 11 }}>
                {DEMO_MAP_MARKERS.length} sample markers
              </span>
            </div>
            <div className="stack-sm">
              {DEMO_MAP_MARKERS.map((m) => {
                const tone =
                  m.type === 'Drop'
                    ? 'secondary'
                    : m.type === 'Fight'
                      ? 'warning'
                      : m.type === 'Death'
                        ? 'error'
                        : 'success';
                return (
                  <button
                    key={m.id}
                    type="button"
                    className="search-result-btn"
                    style={{
                      borderColor:
                        selectedMarkerId === m.id
                          ? 'var(--color-primary)'
                          : 'var(--color-border)',
                      backgroundColor:
                        selectedMarkerId === m.id
                          ? 'rgba(37, 99, 235, 0.14)'
                          : 'var(--color-surface-lowest)',
                    }}
                    onClick={() => setSelectedMarkerId(m.id)}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <Badge tone={tone}>{m.type}</Badge>
                      <span style={{ fontSize: 12 }}>{m.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-muted" style={{ fontSize: 11, marginTop: 12, marginBottom: 0 }}>
              Marker creation and deletion persist to SQLite in a future phase.
            </p>
          </Card>

          <Card compact>
            <h3 className="card-title" style={{ marginBottom: 12 }}>
              Map Legend
            </h3>
            <div className="stack-sm" style={{ fontSize: 12, color: 'var(--color-on-surface-variant)' }}>
              <span className="legend-item">
                <span className="legend-swatch" style={{ backgroundColor: '#4CD7F6' }} />
                Drop Zone
              </span>
              <span className="legend-item">
                <span className="legend-swatch" style={{ backgroundColor: '#FFB95F' }} />
                Fight / Engagement
              </span>
              <span className="legend-item">
                <span className="legend-swatch" style={{ backgroundColor: '#FFB3AD' }} />
                Death / Elimination
              </span>
              <span className="legend-item">
                <span className="legend-swatch" style={{ backgroundColor: '#4EDEA3' }} />
                Important Location
              </span>
              <span className="legend-item">
                <span className="mono text-secondary-accent">--</span>
                Team Movement Path
              </span>
              <span className="legend-item">
                <span className="mono text-secondary-accent">○</span>
                Safe Zone Circle
              </span>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
