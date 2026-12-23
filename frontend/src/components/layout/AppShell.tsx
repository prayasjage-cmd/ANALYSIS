import { useEffect, useState, type ReactNode } from 'react';
import {
  BarChart3,
  Bell,
  Crosshair,
  FileText,
  LayoutGrid,
  Map as MapIcon,
  Menu,
  Search,
  Settings,
  Trophy,
  UserSearch,
  Users,
  X,
} from 'lucide-react';
import { APP_NAME } from '@bgmi/shared';
import { APP_ROUTES, type RouteMeta } from '../../app/routes';
import type { SystemRuntimeState } from '../../hooks/useSystemStatus';
import type { RouteId } from '../../types/app';
import { DEMO_TEAMS, DEMO_TOURNAMENTS, DEMO_RECENT_MATCHES } from '../../data/demoData';
import { Badge, Modal } from '../ui';

const NAV_ICONS: Record<RouteId, ReactNode> = {
  dashboard: <LayoutGrid size={17} aria-hidden="true" />,
  tournaments: <Trophy size={17} aria-hidden="true" />,
  teams: <Users size={17} aria-hidden="true" />,
  'match-analysis': <BarChart3 size={17} aria-hidden="true" />,
  'tactical-map': <MapIcon size={17} aria-hidden="true" />,
  'player-analysis': <UserSearch size={17} aria-hidden="true" />,
  reports: <FileText size={17} aria-hidden="true" />,
  settings: <Settings size={17} aria-hidden="true" />,
};

export interface AppShellProps {
  readonly route: RouteMeta;
  readonly onNavigate: (target: RouteId | string) => void;
  readonly systemState: SystemRuntimeState;
  readonly children: ReactNode;
}

export function AppShell({ route, onNavigate, systemState, children }: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
      } else if (event.key === 'Escape') {
        setSearchOpen(false);
        setNotificationsOpen(false);
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleNav = (id: RouteId) => {
    onNavigate(id);
    setDrawerOpen(false);
  };

  const dotClass =
    systemState.status === 'connected'
      ? 'status-dot--ok'
      : systemState.status === 'error'
        ? 'status-dot--error'
        : 'status-dot--info';

  const statusText =
    systemState.status === 'connected'
      ? systemState.systemInfo
        ? `${systemState.systemInfo.database.driver} ready`
        : 'Backend connected'
      : systemState.status === 'error'
        ? 'API Unavailable'
        : 'Checking API...';

  const q = searchQuery.trim().toLowerCase();
  const quickResults = [
    ...APP_ROUTES.map((r) => ({
      key: `route-${r.id}`,
      label: r.label,
      meta: 'Screen',
      action: () => {
        onNavigate(r.id);
        setSearchOpen(false);
      },
    })),
    ...DEMO_TOURNAMENTS.map((t) => ({
      key: t.id,
      label: t.name,
      meta: 'Tournament (sample)',
      action: () => {
        onNavigate('tournaments');
        setSearchOpen(false);
      },
    })),
    ...DEMO_TEAMS.map((t) => ({
      key: t.id,
      label: `${t.name} (${t.tag})`,
      meta: 'Team (sample)',
      action: () => {
        onNavigate('teams');
        setSearchOpen(false);
      },
    })),
    ...DEMO_RECENT_MATCHES.map((m) => ({
      key: m.matchId,
      label: `${m.matchId} — ${m.teamName}`,
      meta: 'Match (sample)',
      action: () => {
        onNavigate('match-analysis');
        setSearchOpen(false);
      },
    })),
  ].filter((item) => !q || item.label.toLowerCase().includes(q) || item.meta.toLowerCase().includes(q));

  return (
    <div className="app-layout">
      {drawerOpen && (
        <div
          className="sidebar-backdrop"
          aria-hidden="true"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      <aside className={`sidebar ${drawerOpen ? 'sidebar--open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-brand">
          <div className="brand-mark" aria-hidden="true">
            <Crosshair size={18} />
          </div>
          <div className="brand-text">
            <span className="brand-name">{APP_NAME}</span>
            <span className="brand-sub">Local Workspace</span>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            aria-label="Close navigation menu"
            onClick={() => setDrawerOpen(false)}
          >
            <X size={16} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {APP_ROUTES.map((item) => {
            const active = item.id === route.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${active ? 'nav-item--active' : ''}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => handleNav(item.id)}
              >
                {NAV_ICONS[item.id]}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-status-row" role="status">
            <span className={`status-dot ${dotClass}`} aria-hidden="true" />
            <span>{statusText}</span>
          </div>
          <div className="sidebar-status-meta">UI Preview • Sample Data</div>
        </div>
      </aside>

      <div className="workspace-column">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-toggle-btn"
              aria-label="Open navigation menu"
              onClick={() => setDrawerOpen(true)}
            >
              <Menu size={18} />
            </button>
            <h2 className="topbar-title">{route.topbarTitle}</h2>
            <Badge className="topbar-dataset-badge">{route.datasetLabel}</Badge>
          </div>

          <div className="topbar-right">
            <button
              type="button"
              className="global-search-trigger"
              onClick={() => setSearchOpen(true)}
              aria-label="Open global quick search"
            >
              <Search size={14} aria-hidden="true" />
              <span className="global-search-placeholder">
                Search matches, teams, players...
              </span>
              <span className="kbd-hint">Ctrl+K</span>
            </button>

            <div className="popover-anchor">
              <button
                type="button"
                className="topbar-icon-btn"
                aria-label="Notifications"
                aria-expanded={notificationsOpen}
                onClick={() => setNotificationsOpen((prev) => !prev)}
              >
                <Bell size={16} />
                <span className="notification-dot" aria-hidden="true" />
              </button>

              {notificationsOpen && (
                <div className="popover-panel" role="dialog" aria-label="Workspace notifications">
                  <div className="popover-header">
                    <span>Workspace Notices</span>
                    <button
                      type="button"
                      className="btn btn--link"
                      onClick={() => setNotificationsOpen(false)}
                    >
                      Close
                    </button>
                  </div>
                  <div className="popover-body">
                    <div>
                      <strong>Phase 2 UI Preview:</strong> Screen metrics and match rows are
                      illustrative sample data.
                    </div>
                    <div>
                      <strong>Backend API:</strong> {statusText}
                    </div>
                    <div>
                      Live notifications and activity alerts are deferred to later database phases.
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="analyst-profile" aria-label="Local analyst profile">
              <div className="avatar-circle" aria-hidden="true">
                LA
              </div>
              <div className="analyst-meta">
                <span className="analyst-name">Local Analyst</span>
                <span className="analyst-role">Single-User Mode</span>
              </div>
            </div>
          </div>
        </header>

        <main className="workspace-main">{children}</main>
      </div>

      {searchOpen && (
        <Modal
          title="Quick Search (UI Preview)"
          onClose={() => setSearchOpen(false)}
          footer={
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => setSearchOpen(false)}
            >
              Close
            </button>
          }
        >
          <input
            type="search"
            className="input"
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter screens, sample tournaments, teams, or match IDs..."
            aria-label="Quick search input"
          />
          <div className="stack-sm" style={{ maxHeight: 280, overflowY: 'auto' }}>
            {quickResults.slice(0, 12).map((item) => (
              <button
                key={item.key}
                type="button"
                className="search-result-btn"
                onClick={item.action}
              >
                <span>{item.label}</span>
                <Badge>{item.meta}</Badge>
              </button>
            ))}
            {quickResults.length === 0 && (
              <p className="text-muted" style={{ margin: '8px 0', textAlign: 'center' }}>
                No matching screens or sample entries.
              </p>
            )}
          </div>
          <span className="text-muted" style={{ fontSize: 11 }}>
            Searches navigation routes and local illustrative sample records only.
          </span>
        </Modal>
      )}
    </div>
  );
}
