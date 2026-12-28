/**
 * Journaux du navigateur, envoyés au puits de logs du projet poad (règle du
 * produit : un seul endroit pour tous les journaux, poad logs <app>).
 *
 *   import { log } from '@/core/log';
 *   log.info('commande validée', { detail: 'n°42' });
 *   log.error('paiement refusé', { status: 402 });
 *
 * Partent aussi, sans rien écrire : les erreurs non rattrapées, les promesses
 * rejetées, console.error / console.warn, et chaque changement de page (debug).
 * Chaque ligne porte le chemin (sans query string) et l'utilisateur connecté
 * (user_id) ; le serveur (vite en développement, nginx dans l'image) y ajoute le
 * service (nom d'application) et masque ce qui ressemble à un jeton.
 *
 * Envoi groupé : POST /__poad/logs toutes les 2 s, et à la fermeture de la page
 * (sendBeacon). Jamais de mot de passe, de jeton ni de clé dans un message.
 */
type Level = 'debug' | 'info' | 'warn' | 'error';
type Attrs = Record<string, string | number | boolean | null | undefined>;
interface Line {
  ts: string;
  level: Level;
  msg: string;
  attrs: Attrs;
}

const ENDPOINT = '/__poad/logs';
const MAX_QUEUE = 50;
let queue: Line[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let context: Attrs = {};

/** Attributs ajoutés à chaque ligne (user_id : posé par core/auth.ts) */
export function setLogContext(attrs: Attrs): void {
  context = { ...context, ...attrs };
}

function flush(beacon = false): void {
  if (timer) clearTimeout(timer);
  timer = null;
  if (!queue.length) return;
  const body = JSON.stringify(queue);
  queue = [];
  try {
    if (beacon && navigator.sendBeacon) navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'application/json' }));
    else void fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
  } catch {
    /* serveur absent : la ligne est perdue, l'application continue */
  }
}

function push(level: Level, msg: unknown, attrs: Attrs = {}): void {
  const text = msg instanceof Error ? msg.message : typeof msg === 'string' ? msg : safeString(msg);
  if (!text) return;
  queue.push({ ts: new Date().toISOString(), level, msg: text.slice(0, 2000), attrs: { path: location.pathname, ...context, ...attrs } });
  if (queue.length >= MAX_QUEUE || level === 'error') flush();
  else if (!timer) timer = setTimeout(flush, 2000);
}

function safeString(v: unknown): string {
  try {
    return typeof v === 'object' ? JSON.stringify(v) : String(v);
  } catch {
    return String(v);
  }
}

export const log = {
  debug: (msg: unknown, attrs?: Attrs) => push('debug', msg, attrs),
  info: (msg: unknown, attrs?: Attrs) => push('info', msg, attrs),
  warn: (msg: unknown, attrs?: Attrs) => push('warn', msg, attrs),
  error: (msg: unknown, attrs?: Attrs) => push('error', msg, attrs),
};

/** Erreurs du navigateur et console.error / console.warn vers le puits (une fois, au démarrage) */
export function captureBrowserLogs(): void {
  window.addEventListener('error', (e) => push('error', e.error ?? e.message, { event: 'error', stack: e.error instanceof Error ? e.error.stack : undefined }));
  window.addEventListener('unhandledrejection', (e) =>
    push('error', e.reason ?? 'unhandled rejection', { event: 'unhandledrejection', stack: e.reason instanceof Error ? e.reason.stack : undefined }),
  );
  for (const level of ['error', 'warn'] as const) {
    const original = console[level].bind(console);
    console[level] = (...args: unknown[]) => {
      original(...args);
      push(level, args.map((a) => (a instanceof Error ? a.message : typeof a === 'string' ? a : safeString(a))).join(' '), { event: `console.${level}` });
    };
  }
  addEventListener('pagehide', () => flush(true));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush(true);
  });
}
