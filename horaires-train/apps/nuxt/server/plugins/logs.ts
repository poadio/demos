import { randomUUID } from 'node:crypto';
import { getRequestHeader, setResponseHeader, type H3Event } from 'h3';
import { log } from '../utils/log';

/**
 * Une ligne par requête servie par le serveur du front (pages, routes /api,
 * fichiers exceptés), et une ligne par erreur, dans le puits de logs de poad
 * (server/utils/log.ts). request_id : X-Request-Id reçu (passerelle, proxy),
 * sinon un nouveau, renvoyé dans la réponse pour retrouver la ligne.
 */
const ASSET_RE = /^\/(_nuxt|__nuxt|_ipx|favicon|logo|providers)\b|\.(js|css|map|svg|png|jpe?g|webp|ico|woff2?)$/;

const started = new WeakMap<H3Event, { at: number; id: string }>();

export default defineNitroPlugin((nitro) => {
  log('info', `server started (${process.env.NODE_ENV ?? 'development'})`, { event: 'start' });

  nitro.hooks.hook('request', (event) => {
    const incoming = getRequestHeader(event, 'x-request-id');
    const id = incoming && /^[A-Za-z0-9._-]{1,128}$/.test(incoming) ? incoming : randomUUID();
    started.set(event, { at: performance.now(), id });
    event.context.requestId = id;
    setResponseHeader(event, 'x-request-id', id);
  });

  nitro.hooks.hook('afterResponse', (event) => {
    const s = started.get(event);
    const path = event.path.split('?')[0] ?? '/';
    if (!s || ASSET_RE.test(path) || path === '/_poad/log') return;
    const status = event.node.res.statusCode;
    const method = event.method;
    log(status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info', `${method} ${path} ${status}`, {
      request_id: s.id,
      method,
      path,
      status,
      duration_ms: Math.round((performance.now() - s.at) * 10) / 10,
      source: 'server',
    });
  });

  nitro.hooks.hook('error', (error, { event }) => {
    log('error', `${error.name}: ${error.message}`, {
      request_id: event ? started.get(event)?.id ?? null : null,
      path: event ? event.path.split('?')[0] : undefined,
      stack: error.stack?.split('\n').slice(0, 6).join('\n'),
      source: 'server',
    });
  });
});
