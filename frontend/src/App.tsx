import { AppShell } from './components/layout/AppShell';
import { useAppRouter } from './app/routes';
import { useSystemStatus } from './hooks/useSystemStatus';
import type { ApiClientOptions } from './lib/apiClient';
import { DashboardPage } from './pages/DashboardPage';
import { MatchAnalysisPage } from './pages/MatchAnalysisPage';
import { PlayerAnalysisPage } from './pages/PlayerAnalysisPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { TacticalMapPage } from './pages/TacticalMapPage';
import { TeamsPage } from './pages/TeamsPage';
import { TournamentDetailsPage } from './pages/TournamentDetailsPage';
import { TournamentsPage } from './pages/TournamentsPage';

export interface AppProps {
  readonly clientOptions?: ApiClientOptions;
}

export function App({ clientOptions }: AppProps) {
  const { route, tournamentId, navigate } = useAppRouter();
  const { state: systemState, retry } = useSystemStatus(clientOptions);

  const renderPage = () => {
    switch (route.id) {
      case 'dashboard':
        return <DashboardPage onNavigate={navigate} />;
      case 'tournaments':
        return tournamentId ? (
          <TournamentDetailsPage
            tournamentId={tournamentId}
            onBack={() => navigate('tournaments')}
            clientOptions={clientOptions}
          />
        ) : (
          <TournamentsPage
            onOpenDetails={(id) => navigate(`/tournaments/${encodeURIComponent(id)}`)}
            clientOptions={clientOptions}
          />
        );
      case 'teams':
        return <TeamsPage />;
      case 'match-analysis':
        return <MatchAnalysisPage />;
      case 'tactical-map':
        return <TacticalMapPage />;
      case 'player-analysis':
        return <PlayerAnalysisPage />;
      case 'reports':
        return <ReportsPage />;
      case 'settings':
        return <SettingsPage systemState={systemState} onRetrySystemStatus={retry} />;
    }
  };

  return (
    <AppShell route={route} onNavigate={navigate} systemState={systemState}>
      {renderPage()}
    </AppShell>
  );
}
