import { APP_NAME } from '@bgmi/shared';
import { RefreshCw } from 'lucide-react';
import { StatusIndicator } from '../../components/StatusIndicator';
import { useBackendHealth } from '../../hooks/useBackendHealth';
import type { ApiClientOptions } from '../../lib/apiClient';

export interface SystemStatusPanelProps {
  readonly clientOptions?: ApiClientOptions;
}

export function SystemStatusPanel({ clientOptions }: SystemStatusPanelProps) {
  const { state, retry } = useBackendHealth(clientOptions);

  return (
    <section className="status-panel" aria-labelledby="app-title">
      <h1 id="app-title" className="status-title">
        {APP_NAME}
      </h1>
      <p className="status-subtitle">Phase 1 technical foundation — local workstation runtime</p>

      <ul className="status-list">
        <li className="status-row">
          <span className="status-label">Frontend</span>
          <StatusIndicator tone="ok" label="Running" />
        </li>
        <li className="status-row">
          <span className="status-label">Backend API</span>
          {state.status === 'loading' && <StatusIndicator tone="loading" label="Checking..." />}
          {state.status === 'connected' && <StatusIndicator tone="ok" label="Connected" />}
          {state.status === 'error' && <StatusIndicator tone="error" label="Unavailable" />}
        </li>
      </ul>

      {state.status === 'error' && (
        <div className="status-error-box" role="alert">
          <p className="status-error-message">{state.message}</p>
          <button type="button" className="retry-button" onClick={retry}>
            <RefreshCw size={14} aria-hidden="true" />
            <span>Retry connection</span>
          </button>
        </div>
      )}

      <div className="status-meta">
        <span>Mode: Local-first</span>
        <span>
          {state.status === 'connected' ? `Env: ${state.health.environment}` : 'Env: local'}
        </span>
      </div>
    </section>
  );
}
