// Composants web de la bibliothèque (<poad-button>, <poad-field>…) et leurs feuilles
import '@poadio/ui-elements/define';
import './styles/index.css';

import { APP } from './app.meta';
import { pending } from './components/common';
import { auth, initAuth } from './core/auth';
import { loadEnv } from './core/env';
import { decide, type Decision } from './core/guards';
import { captureBrowserLogs, log } from './core/log';
import { current, matchPath, navigate, startRouter } from './core/router';
import { locale, t } from './i18n';
import { ROUTES, type Route } from './routes';
import { createShell, type Shell } from './shell/shell';

/**
 * Démarrage : journaux du navigateur vers le puits de logs, variables
 * d'environnement (/env.json, puis celles du projet poad pour cette
 * application), session, puis rendu de la page de l'adresse courante.
 *
 * Le rendu suit trois choses :
 *  - l'adresse (core/router.ts) : nouvelle page ;
 *  - la langue : tout est redessiné dans la nouvelle langue ;
 *  - la session : la garde de la route est réévaluée ; la page n'est remontée
 *    que si la décision change (attente → page, page → redirection).
 */
const root = document.getElementById('app')!;
let shell: Shell | null = null;
let mounted: { key: string; decision: Decision; cleanups: (() => void)[] } | null = null;

function routeFor(path: string): { route: Route; params: Record<string, string> } {
  for (const route of ROUTES) {
    const params = matchPath(route.path, path);
    if (params) return { route, params };
  }
  return { route: ROUTES[ROUTES.length - 1]!, params: {} };
}

function render(force = false): void {
  const loc = current.get();
  const { route, params } = routeFor(loc.path);
  const decision = decide(route.guard, auth.get(), loc);
  if (decision !== 'ok' && decision !== 'wait') {
    navigate(decision, true);
    return;
  }
  const key = `${route.path}|${loc.path}|${loc.search}`;
  if (!force && mounted && mounted.key === key && mounted.decision === decision) return;

  for (const fn of mounted?.cleanups ?? []) fn();
  const cleanups: (() => void)[] = [];
  mounted = { key, decision, cleanups };
  document.title = route.title && loc.path !== '/' ? `${t(route.title)} · ${APP.name}` : APP.name;

  const content = decision === 'wait' ? pending() : route.page({ params, onCleanup: (fn) => cleanups.push(fn) });
  if (route.layout === 'shell') {
    if (!shell || force) {
      shell?.destroy();
      shell = createShell();
      root.replaceChildren(shell.el);
    }
    shell.setTitle(route.title ? t(route.title) : '');
    shell.setContent(content);
  } else {
    shell?.destroy();
    shell = null;
    root.replaceChildren(content);
  }
}

async function start(): Promise<void> {
  captureBrowserLogs();
  startRouter();
  await loadEnv();
  // La première page s'affiche (en attente si elle est gardée) pendant la lecture de la session
  current.subscribe(() => {
    log.debug(`page ${current.get().path}`, { event: 'navigation' });
    render();
  });
  locale.subscribe(() => render(true));
  auth.subscribe(() => render());
  render();
  await initAuth();
  log.info('application started', { event: 'start' });
}

void start();
