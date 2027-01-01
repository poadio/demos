'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { createClient } from '@poadio/client-js';
import { UI_FR, UiI18nProvider } from '@poadio/ui-react';
import { Setup } from '@/components/setup';
import { configFrom, EnvProvider } from '@/core/env';
import { BrowserLogs } from '@/core/log';
import { connectStores, stores } from '@/core/stores';

/**
 * Toute l'application : variables, journaux du navigateur, langue des composants, et le client poad. Il n'existe que
 * dans le navigateur ; les écrans attendent donc les stores. Pas de compte : on joue avec un pseudo.
 */
export function Providers({ env, children }: { env: Record<string, string>; children: ReactNode }) {
  const config = configFrom(env);
  const [pret, setPret] = useState(false);
  useEffect(() => {
    if (!config) return;
    if (!stores) connectStores(createClient(config.url, config.anonKey, { app: config.app }));
    setPret(true);
    // Une fois : la configuration ne change pas sans recharger la page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <EnvProvider values={env}>
      <BrowserLogs />
      <UiI18nProvider locale="fr-FR" messages={UI_FR}>
        {!config ? <Setup /> : pret ? children : <main className="scene" aria-busy="true" />}
      </UiI18nProvider>
    </EnvProvider>
  );
}
