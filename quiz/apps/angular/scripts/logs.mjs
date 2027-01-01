// Journaux du front vers le puits de logs du projet poad (poad logs <app>).
//
// En développement, bun start (scripts/dev.mjs) envoie au collecteur du projet
// poad local (UDP, GELF, 127.0.0.1:<[logs] gelf_port de poad/config.toml>) :
//   - les lignes de ng serve (démarrage, erreurs de compilation, rechargements) ;
//   - celles du navigateur (src/app/core/log.ts : erreurs, avertissements,
//     navigation, log.info() de l'application), reçues sur POST /__poad/logs
//     (ng serve les passe, par son proxy, au petit serveur logReceiver ci-dessous).
// Chaque ligne est au format commun (docs/logging.md de l'infra) : ts, level,
// service = nom d'application (POAD_APP, sinon poad.app du package.json), msg, et des attributs pour
// la retrouver (source, path, user_id…). Jamais de secret : les attributs
// sensibles et les jetons dans les messages sont masqués ici, quoi qu'envoie
// le navigateur.
//
// En production (image Docker), nginx fait la même chose (docker/logs.js).
import { createSocket } from 'node:dgram';
import { createServer } from 'node:http';
import { hostname } from 'node:os';

export const LEVELS = ['debug', 'info', 'warn', 'error', 'fatal'];
const SYSLOG = { debug: 7, info: 6, warn: 4, error: 3, fatal: 2 };
const MAX_MSG = 2000;
const MAX_ATTR = 500;
/** Attributs gardés d'une ligne du navigateur (le reste est ignoré) */
const ATTRS = ['source', 'path', 'route', 'user_id', 'role', 'session', 'stack', 'event', 'status', 'url', 'detail', 'duration_ms'];
const SECRET_KEY = /pass(word)?|token|secret|apikey|api_key|authorization|cookie|code|nonce|jwt/i;

/** Jetons et clés retirés d'un texte : JWT, paramètres sensibles d'URL, en-têtes */
export function mask(text) {
  return String(text)
    .replace(/eyJ[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]+/g, '[jwt]')
    .replace(/\b(access_token|refresh_token|token|apikey|api_key|password|secret|code|jwt|nonce)=([^&\s"']+)/gi, '$1=[masked]')
    .replace(/\b(Bearer)\s+[A-Za-z0-9._~+/-]+=*/g, '$1 [masked]');
}

/** Chemin sans query string ni fragment (le retour d'un lien e-mail y porte des jetons) */
export const pathOnly = (p) => String(p ?? '').split(/[?#]/)[0].slice(0, MAX_ATTR);

const clip = (s, n) => (s.length > n ? `${s.slice(0, n)}…` : s);

/**
 * Une ligne envoyée par le navigateur, nettoyée : niveau connu, message coupé
 * et masqué, attributs choisis, jamais de clé sensible ; null si inutilisable.
 */
export function browserEntry(raw, service) {
  if (!raw || typeof raw !== 'object') return null;
  const msg = typeof raw.msg === 'string' ? raw.msg.replace(/\s+/g, ' ').trim() : '';
  if (!msg) return null;
  const level = LEVELS.includes(raw.level) ? raw.level : 'info';
  const ts = typeof raw.ts === 'string' && !Number.isNaN(Date.parse(raw.ts)) ? new Date(raw.ts).toISOString() : new Date().toISOString();
  const out = { ts, level, service, msg: clip(mask(msg), MAX_MSG), source: 'browser' };
  const attrs = raw.attrs && typeof raw.attrs === 'object' ? raw.attrs : {};
  for (const key of ATTRS) {
    const v = attrs[key];
    if (v === undefined || v === null || SECRET_KEY.test(key)) continue;
    if (key === 'source') continue;
    let value = typeof v === 'number' || typeof v === 'boolean' ? v : clip(mask(String(v)), key === 'stack' ? MAX_MSG : MAX_ATTR);
    if (key === 'path' || key === 'route' || key === 'url') value = mask(pathOnly(value));
    out[key] = value;
  }
  return out;
}

/** Ligne au format commun pour une ligne de sortie de ng serve */
export function serverEntry(text, service, level = 'info') {
  // eslint-disable-next-line no-control-regex
  const msg = String(text).replace(/\u001b\[[0-9;]*m/g, '').replace(/\s+/g, ' ').trim();
  if (!msg) return null;
  return { ts: new Date().toISOString(), level: LEVELS.includes(level) ? level : 'info', service, msg: clip(mask(msg), MAX_MSG), source: 'ng' };
}

/**
 * Émetteur GELF vers le collecteur du projet : send(entry). Sans port (pas de
 * projet poad local, engine sans collecteur), les lignes ne vont nulle part
 * ailleurs : enabled vaut false et send ne fait rien. UDP : jamais bloquant,
 * une ligne perdue si l'engine est arrêté.
 */
export function gelfSender(port, { host = '127.0.0.1', container = 'front' } = {}) {
  if (!port) return { enabled: false, send() {}, close() {} };
  const socket = createSocket('udp4');
  socket.unref();
  socket.on('error', () => {});
  const me = hostname();
  return {
    enabled: true,
    send(entry) {
      if (!entry) return;
      const gelf = {
        version: '1.1',
        host: me,
        // La ligne au format commun : le collecteur la reprend telle quelle (service, attributs)
        short_message: JSON.stringify(entry),
        timestamp: Date.parse(entry.ts) / 1000,
        level: SYSLOG[entry.level] ?? 6,
        _container_name: container,
      };
      socket.send(Buffer.from(JSON.stringify(gelf)), port, host);
    },
    close() {
      try {
        socket.close();
      } catch {
        /* déjà fermé */
      }
    },
  };
}

/**
 * Petit serveur HTTP (127.0.0.1, port libre) qui reçoit les lignes du
 * navigateur : ng serve lui passe POST /__poad/logs par son proxy (bun start
 * écrit la configuration). Chaque ligne est nettoyée (browserEntry) puis
 * envoyée par send. Rend { port, close }.
 */
export function logReceiver(service, send) {
  const server = createServer((req, res) => {
    if (req.url?.split('?')[0] !== '/__poad/logs') {
      res.statusCode = 404;
      return res.end();
    }
    if (req.method !== 'POST') {
      res.statusCode = 405;
      return res.end();
    }
    let body = '';
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size <= 64 * 1024) body += chunk;
    });
    req.on('end', () => {
      res.statusCode = 204;
      res.end();
      if (size > 64 * 1024) return;
      try {
        const parsed = JSON.parse(body);
        const list = Array.isArray(parsed) ? parsed.slice(0, 50) : [parsed];
        for (const raw of list) send(browserEntry(raw, service));
      } catch {
        /* corps illisible : ignoré */
      }
    });
  });
  return new Promise((ok, ko) => {
    server.once('error', ko);
    server.listen(0, '127.0.0.1', () => {
      server.unref();
      ok({ port: /** @type {import('node:net').AddressInfo} */ (server.address()).port, close: () => server.close() });
    });
  });
}
