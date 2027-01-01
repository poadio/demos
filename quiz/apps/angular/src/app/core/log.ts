/**
 * Journaux du navigateur, envoyés au puits de logs du projet poad (règle du
 * produit : un seul endroit pour tous les journaux, poad logs <app>).
 *
 *   import { log } from './core/log';
 *   log.info('commande validée', { detail: 'n°42' });
 *   log.error('paiement refusé', { status: 402 });
 *
 * Partent aussi, sans rien écrire : les erreurs non rattrapées, les promesses
 * rejetées, console.error / console.warn (dont les erreurs qu'Angular rattrape :
 * son ErrorHandler les écrit avec console.error), et chaque changement de page
 * (debug, app.ts).
 * Chaque ligne porte le chemin (sans query string) et l'utilisateur connecté
 * (user_id) ; le serveur (bun start en développement, nginx dans l'image) y ajoute le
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

/** Attributs ajoutés à chaque ligne (user_id, role : posés par core/auth.service.ts) */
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

/**
 * Une même erreur arrive deux fois : par window (error, unhandledrejection),
 * puis par l'ErrorHandler d'Angular (provideBrowserGlobalErrorListeners), qui
 * l'écrit avec console.error('ERROR', err). Une seule ligne part : la
 * seconde, à moins de 2 s et avec le même message, est ignorée.
 */
const recent = new Map<string, number>();
function seen(message: string): boolean {
  const now = Date.now();
  for (const [k, t] of recent) if (now - t > 2000) recent.delete(k);
  if (recent.has(message)) return true;
  recent.set(message, now);
  return false;
}

const messageOf = (v: unknown): string => (v instanceof Error ? v.message : typeof v === 'string' ? v : safeString(v));

/** Erreurs du navigateur et console.error / console.warn vers le puits (une fois, au démarrage) */
export function captureBrowserLogs(): void {
  window.addEventListener('error', (e) => {
    const err: unknown = e.error ?? e.message;
    if (!seen(messageOf(err))) push('error', err, { event: 'error', stack: e.error instanceof Error ? e.error.stack : undefined });
  });
  window.addEventListener('unhandledrejection', (e) => {
    const reason: unknown = e.reason ?? 'unhandled rejection';
    if (!seen(messageOf(reason))) push('error', reason, { event: 'unhandledrejection', stack: e.reason instanceof Error ? e.reason.stack : undefined });
  });
  for (const level of ['error', 'warn'] as const) {
    const original = console[level].bind(console);
    console[level] = (...args: unknown[]) => {
      original(...args);
      const err = args.find((a): a is Error => a instanceof Error);
      if (level === 'error' && err && seen(err.message)) return;
      push(level, args.map(messageOf).join(' '), { event: `console.${level}`, stack: err?.stack });
    };
  }
  addEventListener('pagehide', () => flush(true));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush(true);
  });
}
