// Composants des pages : feuilles de @poadio/ui-core, une fois pour toute l'application
import '@poadio/ui-core/tokens.css';
import '@poadio/ui-core/base.css';
import '@poadio/ui-core/icon.css';
import '@poadio/ui-core/button.css';
import '@poadio/ui-core/field.css';
import '@poadio/ui-core/password.css';
import '@poadio/ui-core/meter.css';
import '@poadio/ui-core/select.css';
import '@poadio/ui-core/option-list.css';
import '@poadio/ui-core/floating.css';
import '@poadio/ui-core/sheet.css';
import '@poadio/ui-core/tooltip.css';
import '@poadio/ui-core/popover.css';
import '@poadio/ui-core/menu.css';
import '@poadio/ui-core/tabs.css';
import '@poadio/ui-core/tag.css';
import '@poadio/ui-core/message.css';
import '@poadio/ui-core/divider.css';
import '@poadio/ui-core/progress.css';
import '@poadio/ui-core/toast.css';
import '@poadio/ui-core/card.css';
// Table liée à un store (src/core/stores.ts). Autre composant : ajoutez sa feuille, ou remplacez toute la liste par
// '@poadio/ui-core/styles/all.css' (tous les composants, 88 ko compressés)
import '@poadio/ui-core/table.css';
import '@poadio/ui-core/paginator.css';
import '@poadio/ui-core/combo.css';
import '@poadio/ui-core/segmented.css';
import '@poadio/ui-core/map.css';
import 'maplibre-gl/dist/maplibre-gl.css';
import './globals.css';
import './shell.css';
import './trains.css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { APP } from '@/app.meta';
import { publicEnv } from '@/core/env.server';
import { THEME_SCRIPT } from '@/core/theme-script';
import { getLocale } from '@/i18n/server';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: { default: APP.name, template: `%s · ${APP.name}` },
  description: APP.description,
};

/**
 * Racine, rendue par le serveur À CHAQUE REQUÊTE (la langue lit les cookies) :
 * les variables publiques (POAD_URL, POAD_ANON_KEY, PUBLIC_*) sont lues dans
 * l'environnement du serveur et dans le projet poad (variables de cette
 * application) à ce moment-là, jamais compilées dans le code.
 * L'image Docker est donc construite une fois et configurée au démarrage.
 */
export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <Providers env={await publicEnv()} locale={locale}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
