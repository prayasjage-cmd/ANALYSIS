import type { ReactNode } from 'react';

export interface AppShellProps {
  readonly children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return <main className="app-shell">{children}</main>;
}
