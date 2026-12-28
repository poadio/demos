import { createLogger, defineConfig, type Connect, type Logger, type Plugin } from 'vite';
// Modules Node des scripts (sans types : ils sont aussi lancés seuls, par node)
// @ts-expect-error module JavaScript
import { appName, gelfPort, publicEnv, root } from './scripts/env.mjs';
// @ts-expect-error module JavaScript
import { browserEntry, gelfSender, serverEntry } from './scripts/logs.mjs';

/**
 * Serveur de développement (bun start → vite) :
 *   - GET /env.json : variables publiques relues À CHAQUE REQUÊTE (scripts/env.mjs),
 *     comme le fait docker/40-env-json.sh au démarrage du conteneur ;
 *   - POST /__poad/logs : journaux du navigateur, envoyés au puits de logs du
 *     projet poad avec ceux du serveur Vite (scripts/logs.mjs) : poad logs <app>.
 * Rien n'est compilé dans le code : la même construction se déploie partout.
 */
const service = appName(root) || 'web';
const sink = gelfSender(gelfPort(root), { container: service });

function poadPlugin(mode: string): Plugin {
  const envJson: Connect.NextHandleFunction = (req, res, next) => {
    if (req.method !== 'GET' || req.url?.split('?')[0] !== '/env.json') return next();
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify(publicEnv(mode)));
  };
  const logs: Connect.NextHandleFunction = (req, res, next) => {
    if (req.url?.split('?')[0] !== '/__poad/logs') return next();
    if (req.method !== 'POST') {
      res.statusCode = 405;
      return res.end();
    }
    let body = '';
    let size = 0;
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size <= 64 * 1024) body += chunk;
    });
    req.on('end', () => {
      res.statusCode = 204;
      res.end();
      if (size > 64 * 1024) return;
      try {
        const parsed: unknown = JSON.parse(body);
        const list = Array.isArray(parsed) ? parsed.slice(0, 50) : [parsed];
        for (const raw of list) sink.send(browserEntry(raw, service));
      } catch {
        /* corps illisible : ignoré */
      }
    });
  };
  return {
    name: 'poad',
    configureServer(server) {
      server.middlewares.use(envJson);
      server.middlewares.use(logs);
    },
    configurePreviewServer(server) {
      server.middlewares.use(envJson);
      server.middlewares.use(logs);
    },
  };
}

/** Journal de Vite : à l'écran comme d'habitude, et dans le puits de logs */
function teeLogger(): Logger {
  const logger = createLogger();
  const wrap = (level: 'info' | 'warn' | 'error', original: Logger['info']) =>
    ((msg, options) => {
      original(msg, options);
      sink.send(serverEntry(msg, service, level));
    }) as Logger['info'];
  logger.info = wrap('info', logger.info.bind(logger));
  logger.warn = wrap('warn', logger.warn.bind(logger));
  logger.warnOnce = wrap('warn', logger.warnOnce.bind(logger));
  logger.error = wrap('error', logger.error.bind(logger));
  return logger;
}

export default defineConfig(({ mode, command }) => ({
  plugins: [poadPlugin(mode)],
  customLogger: command === 'serve' && sink.enabled ? teeLogger() : undefined,
  resolve: { alias: { '@': `${root}/src` } },
  server: { strictPort: true },
  preview: { strictPort: true },
  build: { target: 'es2022', chunkSizeWarningLimit: 2000 },
}));
