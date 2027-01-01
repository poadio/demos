// Feuilles de @poadio/ui-core (une par composant utilisé), puis celle du quiz
import '@poadio/ui-core/tokens.css';
import '@poadio/ui-core/base.css';
import '@poadio/ui-core/button.css';
import '@poadio/ui-core/field.css';
import '@poadio/ui-core/otp.css';
import '@poadio/ui-core/qrcode.css';
import './quiz.css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { connection } from 'next/server';
import { publicEnv } from '@/core/env.server';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: 'Quiz en direct',
  description: 'Une question sur le grand écran, quatre formes sur chaque téléphone.',
};

/**
 * Racine, rendue par le serveur À CHAQUE REQUÊTE (connection) : POAD_URL et POAD_ANON_KEY sont lues dans son
 * environnement à ce moment-là, jamais compilées. L'image Docker est construite une fois et configurée au démarrage.
 */
export default async function RootLayout({ children }: { children: ReactNode }) {
  await connection();
  return (
    <html lang="fr">
      <body>
        <Providers env={await publicEnv()}>{children}</Providers>
      </body>
    </html>
  );
}
