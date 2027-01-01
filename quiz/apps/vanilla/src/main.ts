// Composants web de la bibliothèque (<poad-button>, <poad-otp>…) et leurs feuilles
import { registerUiMessages, setUiLocale, UI_FR } from '@poadio/ui-elements';
import '@poadio/ui-elements/define';
import './styles/index.css';

import { loadEnv } from './core/env';
import { captureBrowserLogs, log } from './core/log';
import { connect } from './core/poad';
import { current, matchPath, startRouter } from './core/router';
import { SetupPage } from './pages/setup';
import { ROUTES } from './routes';

/**
 * Démarrage : journaux du navigateur vers le puits de logs, variables d'environnement (/env.json, puis celles du projet
 * poad), client et stores, puis la page de l'adresse courante. Pas de compte : on joue avec un pseudo.
 */
const root = document.getElementById('app')!;
let menage: (() => void)[] = [];

function render(): void {
  for (const fn of menage) fn();
  menage = [];
  const { path } = current.get();
  log.debug(`page ${path}`, { event: 'navigation' });
  for (const route of ROUTES) {
    const params = matchPath(route.path, path);
    if (params) return root.replaceChildren(route.page({ params, onCleanup: (fn) => menage.push(fn) }));
  }
}

async function start(): Promise<void> {
  registerUiMessages('fr', UI_FR);
  setUiLocale('fr-FR');
  captureBrowserLogs();
  startRouter();
  await loadEnv();
  if (!connect()) return root.replaceChildren(SetupPage());
  current.subscribe(render);
  render();
  log.info('application started', { event: 'start' });
}

void start();
