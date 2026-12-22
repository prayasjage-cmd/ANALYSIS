import { AlertCircle, CheckCircle2, LoaderCircle } from 'lucide-react';

export type IndicatorTone = 'ok' | 'error' | 'loading';

export interface StatusIndicatorProps {
  readonly tone: IndicatorTone;
  readonly label: string;
}

export function StatusIndicator({ tone, label }: StatusIndicatorProps) {
  return (
    <span className={`status-indicator status-indicator--${tone}`} role="status">
      {tone === 'ok' && <CheckCircle2 size={16} aria-hidden="true" />}
      {tone === 'error' && <AlertCircle size={16} aria-hidden="true" />}
      {tone === 'loading' && (
        <LoaderCircle size={16} className="status-spin" aria-hidden="true" />
      )}
      <span>{label}</span>
    </span>
  );
}
