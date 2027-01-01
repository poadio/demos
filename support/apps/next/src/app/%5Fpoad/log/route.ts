/**
 * POST /_poad/log (dossier « %5Fpoad » : un dossier « _poad » serait privé pour
 * Next.js). Erreurs du navigateur (src/core/log.ts) versées au puits de logs
 * par le serveur du front : une ligne { source: 'browser' }. Corps limité,
 * débit limité par adresse, texte nettoyé (src/core/log.server.ts).
 */
import { log, pathOnly, scrub, type Level } from '@/core/log.server';

export const dynamic = 'force-dynamic';

const LEVELS: Level[] = ['info', 'warn', 'error'];
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 30;
const MAX_BODY = 8192;
const seen = new Map<string, { at: number; n: number }>();

const empty = (status: number) => new Response(null, { status });

export async function POST(request: Request) {
  const ip = (request.headers.get('x-forwarded-for') ?? '').split(',')[0]?.trim() || 'local';
  const now = Date.now();
  const hit = seen.get(ip);
  if (hit && now - hit.at < WINDOW_MS) {
    if (++hit.n > MAX_PER_WINDOW) return empty(429);
  } else seen.set(ip, { at: now, n: 1 });
  if (seen.size > 5000) seen.clear();

  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY) return empty(413);
  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) return empty(413);
    const raw: unknown = JSON.parse(text);
    if (!raw || typeof raw !== 'object') return empty(400);
    body = raw as Record<string, unknown>;
  } catch {
    return empty(400);
  }
  const level = LEVELS.includes(body.level as Level) ? (body.level as Level) : 'error';
  const msg = typeof body.msg === 'string' && body.msg.trim() ? body.msg : 'browser error';
  log(level, msg, {
    source: 'browser',
    request_id: request.headers.get('x-request-id'),
    path: typeof body.path === 'string' ? scrub(pathOnly(body.path)) : undefined,
    kind: typeof body.kind === 'string' ? body.kind.slice(0, 40) : undefined,
    stack: typeof body.stack === 'string' ? scrub(body.stack, 1500) : undefined,
  });
  return empty(204);
}
