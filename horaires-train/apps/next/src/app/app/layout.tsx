import type { ReactNode } from 'react';
import { Configured } from '@/core/guards';
import { AppShell } from '@/components/shell/app-shell';

/** Cadre de toutes les pages de app/ : rail, barre du haut, canevas */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Configured>
      <AppShell>{children}</AppShell>
    </Configured>
  );
}
