/**
 * Runtime Node seulement (chargé par src/instrumentation.ts).
 * Journaux du serveur Next.js dans le puits de logs de poad (src/core/log.server.ts) :
 *
 * - une ligne par requête servie (pages, routes, actions ; pas les fichiers
 *   de /_next, les images ni les préchargements réussis du routeur) : `GET /app 200`, request_id, path (sans chaîne
 *   de requête), status, duration_ms ;
 * - les erreurs du rendu et des routes : onRequestError de src/instrumentation.ts.
 *
 * request_id : X-Request-Id reçu (passerelle, proxy), sinon un nouveau, renvoyé
 * dans la réponse et lisible par le code (headers().get('x-request-id')).
 *
 * Next.js n'a pas de crochet « réponse envoyée » : on écoute les
 * requêtes du serveur HTTP de Node, le même en `next dev` et dans l'image
 * (serveur autonome).
 */
import http, { type IncomingMessage, type ServerResponse } from 'node:http';
import { log, pathOnly } from './log.server';

const ASSET_RE = /^\/(_next|__nextjs|favicon|logo|icon|providers|apple-icon)\b|\.(js|css|map|svg|png|jpe?g|webp|gif|ico|txt|woff2?)$/;
const ID_RE = /^[A-Za-z0-9._-]{1,128}$/;
const PATCHED = Symbol.for('poad.requestLogs');

/** Une ligne par requête servie ; une seule fois par processus */
export function installRequestLogs(): void {
  const proto = http.Server.prototype as unknown as Record<symbol, boolean> & { emit: (event: string, ...args: unknown[]) => boolean };
  if (proto[PATCHED]) return; // rechargement de next dev : déjà en place
  proto[PATCHED] = true;

  const emit = proto.emit;
  proto.emit = function (this: unknown, event: string, ...args: unknown[]) {
    if (event === 'request') {
      try {
        const [req, res] = args as [IncomingMessage, ServerResponse];
        const path = pathOnly(req.url) || '/';
        const incoming = req.headers['x-request-id'];
        const id = typeof incoming === 'string' && ID_RE.test(incoming) ? incoming : crypto.randomUUID();
        req.headers['x-request-id'] = id;
        res.setHeader('x-request-id', id);
        if (!ASSET_RE.test(path) && path !== '/_poad/log') {
          const at = performance.now();
          // Préchargement des liens par le routeur (next-router-prefetch) : pas une
          // visite, seulement s'il échoue
          const prefetch = req.headers['next-router-prefetch'] !== undefined;
          res.once('finish', () => {
            const status = res.statusCode;
            if (prefetch && status < 400) return;
            const method = req.method ?? 'GET';
            log(status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info', `${method} ${path} ${status}`, {
              request_id: id,
              method,
              path,
              status,
              duration_ms: Math.round((performance.now() - at) * 10) / 10,
              source: 'server',
            });
          });
        }
      } catch {
        // Un journal ne doit jamais empêcher de servir la requête
      }
    }
    return emit.call(this, event, ...args);
  };

  log('info', `server started (${process.env.NODE_ENV ?? 'development'})`, { event: 'start' });
}
