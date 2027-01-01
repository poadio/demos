/**
 * Journaux du serveur Next.js dans le puits de logs de poad : une ligne par
 * requête (src/core/request-log.server.ts) et une par erreur du rendu ou d'une
 * route (onRequestError), au format commun (src/core/log.server.ts).
 */
import type { Instrumentation } from 'next';

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { installRequestLogs } = await import('./core/request-log.server');
    installRequestLogs();
  }
}

export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { log, pathOnly, scrub } = await import('./core/log.server');
  const e = error instanceof Error ? error : new Error(String(error));
  const id = request.headers['x-request-id'];
  log('error', `${e.name}: ${e.message}`, {
    request_id: typeof id === 'string' ? id : null,
    method: request.method,
    path: pathOnly(request.path),
    route: context.routePath,
    route_type: context.routeType,
    digest: (error as { digest?: string }).digest,
    stack: e.stack ? scrub(e.stack.split('\n').slice(0, 6).join('\n'), 1500) : undefined,
    source: 'server',
  });
};
