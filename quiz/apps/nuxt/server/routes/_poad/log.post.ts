import { readBody, setResponseStatus } from 'h3';
import { log, scrub, type Level } from '../../utils/log';

/**
 * Erreurs du navigateur (app/plugins/logs.client.ts) versées au puits de logs
 * par le serveur du front : une ligne { source: 'browser' }. Corps limité,
 * débit limité par adresse, texte nettoyé (server/utils/log.ts).
 */
const LEVELS: Level[] = ['info', 'warn', 'error'];
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 30;
const seen = new Map<string, { at: number; n: number }>();

export default defineEventHandler(async (event) => {
  const ip = event.node.req.socket.remoteAddress ?? '';
  const now = Date.now();
  const hit = seen.get(ip);
  if (hit && now - hit.at < WINDOW_MS) {
    if (++hit.n > MAX_PER_WINDOW) return setResponseStatus(event, 429), null;
  } else seen.set(ip, { at: now, n: 1 });
  if (seen.size > 5000) seen.clear();

  if (Number(event.node.req.headers['content-length'] ?? 0) > 8192) return setResponseStatus(event, 413), null;
  let body: Record<string, unknown> = {};
  try {
    const raw = await readBody<unknown>(event);
    body = (typeof raw === 'string' ? JSON.parse(raw) : raw) as Record<string, unknown>;
  } catch {
    return setResponseStatus(event, 400), null;
  }
  const level = LEVELS.includes(body.level as Level) ? (body.level as Level) : 'error';
  const msg = typeof body.msg === 'string' && body.msg.trim() ? body.msg : 'browser error';
  log(level, msg, {
    source: 'browser',
    request_id: event.context.requestId ?? null,
    path: typeof body.path === 'string' ? body.path.split('?')[0]?.slice(0, 300) : undefined,
    kind: typeof body.kind === 'string' ? body.kind.slice(0, 40) : undefined,
    stack: typeof body.stack === 'string' ? scrub(body.stack, 1500) : undefined,
  });
  setResponseStatus(event, 204);
  return null;
});
