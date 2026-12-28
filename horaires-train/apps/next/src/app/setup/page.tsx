import Link from 'next/link';
import { PoadCard, PoadMessage } from '@poadio/ui-react';
import { Brand } from '@/components/brand';
import { Rich } from '@/components/rich';
import { getT, titled } from '@/i18n/server';

export const generateMetadata = titled('title.setup');

const SAMPLE = 'docker run -p 8080:3000 \\\n  -e POAD_URL=https://mon-projet.example.com \\\n  -e POAD_ANON_KEY=eyJ… mon-app';

/** Affichée tant que POAD_URL et POAD_ANON_KEY manquent : comment brancher l'application sur poad */
export default async function SetupPage() {
  const t = await getT();
  return (
    <div className="screen screen-top">
      <section className="page setup" style={{ width: '100%', maxWidth: 620 }}>
        <Link href="/" className="home-link">
          <Brand size={32} />
        </Link>
        <h1>{t('setup.title')}</h1>
        <PoadMessage severity="warning" variant="soft">
          <Rich text={t('setup.missing')} />
        </PoadMessage>
        <PoadCard>
          <ol>
            <li>
              <Rich text={t('setup.local')} />
            </li>
            <li>
              <Rich text={t('setup.dotenv')} />
            </li>
          </ol>
          <p className="muted">{t('setup.docker')}</p>
          <pre className="json">{SAMPLE}</pre>
        </PoadCard>
      </section>
    </div>
  );
}
