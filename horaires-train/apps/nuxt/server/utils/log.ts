import { createSocket, type Socket } from 'node:dgram';
import { hostname } from 'node:os';
import pkg from '../../package.json';

/**
 * Journaux du front, au format commun du puits de logs de poad :
 * une ligne JSON { ts, level, service, msg, request_id, ...attributs }.
 *
 * - Toujours sur la sortie standard : dans un conteneur lancé avec le pilote
 *   gelf de Docker (--log-driver gelf), elle arrive telle quelle dans le puits.
 * - Et, si POAD_LOGS_GELF=udp://hôte:port est donné, envoyée directement au
 *   collecteur du projet poad (GELF en UDP, au mieux, sans jamais bloquer) :
 *   `bun start` le pose d'après [logs] gelf_port de poad/config.toml, donc
 *   `poad logs <application>` montre les lignes du front en développement.
 *
 * service : le nom d'application du front (POAD_APP, poad.app du package.json,
 * sinon le nom du paquet ; « front » à défaut). Jamais de secret : ni en-têtes,
 * ni corps, ni chaîne de requête (elle peut porter un code ou un jeton).
 */
export type Level = 'debug' | 'info' | 'warn' | 'error';

const APP_RE = /^[a-z][a-z0-9-]{0,62}$/;

function serviceName(): string {
  const env = process.env;
  if (APP_RE.test(env.POAD_APP ?? '')) return env.POAD_APP as string;
  const manifest = pkg as { name?: string; poad?: { app?: string } };
  if (APP_RE.test(manifest.poad?.app ?? '')) return manifest.poad?.app as string;
  const name = String(manifest.name ?? '')
    .replace(/^@[^/]+\//, '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^[^a-z]+|-+$/g, '')
    .slice(0, 63);
  return APP_RE.test(name) ? name : 'front';
}

// Valeurs qui ressemblent à un jeton (JWT, clé, mot de passe dans une URL) : masquées
const JWT_RE = /eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g;
const SECRET_RE = /\b(token|access_token|refresh_token|apikey|api_key|password|secret|code)=([^&\s"']+)/gi;
const URL_AUTH_RE = /(\/\/[^/\s:@]+:)[^@\s/]+@/g;

/** Texte sans valeur secrète, 1000 caractères au plus */
export function scrub(text: string, max = 1000): string {
  return String(text).replace(JWT_RE, '[jwt]').replace(SECRET_RE, '$1=[hidden]').replace(URL_AUTH_RE, '$1[hidden]@').slice(0, max);
}

let gelf: { socket: Socket; host: string; port: number } | null | undefined;

function gelfTarget() {
  if (gelf !== undefined) return gelf;
  gelf = null;
  const m = /^udp:\/\/([^:/]+):(\d+)\/?$/.exec(process.env.POAD_LOGS_GELF ?? '');
  if (m) {
    const socket = createSocket('udp4');
    socket.on('error', () => {}); // collecteur arrêté : la sortie standard suffit
    socket.unref();
    gelf = { socket, host: m[1] as string, port: Number(m[2]) };
  }
  return gelf;
}

const SYSLOG: Record<Level, number> = { debug: 7, info: 6, warn: 4, error: 3 };

/** Écrit une ligne : log('info', 'GET / 200', { request_id, status }) */
export function log(level: Level, msg: string, attrs: Record<string, unknown> = {}): void {
  const service = serviceName();
  const entry = { ts: new Date().toISOString(), level, service, msg: scrub(msg), framework: 'nuxt', ...attrs };
  const line = JSON.stringify(entry);
  (level === 'error' || level === 'warn' ? process.stderr : process.stdout).write(line + '\n');
  const target = gelfTarget();
  if (target) {
    // GELF 1.1 : le message court est la ligne JSON, que le collecteur lit telle quelle
    const payload = Buffer.from(
      JSON.stringify({ version: '1.1', host: hostname(), short_message: line, level: SYSLOG[level], _container_name: service }),
    );
    if (payload.length < 8000) target.socket.send(payload, target.port, target.host, () => {});
  }
}
