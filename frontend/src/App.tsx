import { AppShell } from './app/AppShell';
import { SystemStatusPanel } from './features/system-status/SystemStatusPanel';

export function App() {
  return (
    <AppShell>
      <SystemStatusPanel />
    </AppShell>
  );
}
