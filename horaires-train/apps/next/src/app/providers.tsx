'use client';
import type { ReactNode } from 'react';
import { PoadToast } from '@poadio/ui-react';
import { AuthProvider } from '@/core/auth';
import { EnvProvider } from '@/core/env';
import { BrowserLogs } from '@/core/log';
import { ThemeProvider } from '@/core/theme';
import { I18nProvider } from '@/i18n/client';
import type { Locale } from '@/i18n';

/** Fournisseurs de toute l'application : variables, langue, thème, session, toasts, journaux du navigateur */
export function Providers({ env, locale, children }: { env: Record<string, string>; locale: Locale; children: ReactNode }) {
  return (
    <EnvProvider values={env}>
      <BrowserLogs />
      <I18nProvider locale={locale}>
        <ThemeProvider>
          <AuthProvider>
            {children}
            <PoadToast position="bottom-right" />
          </AuthProvider>
        </ThemeProvider>
      </I18nProvider>
    </EnvProvider>
  );
}
