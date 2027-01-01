/**
 * Erreurs du navigateur dans le puits de logs du projet poad : erreurs non
 * rattrapées, promesses rejetées, erreurs des composants Vue, envoyées au
 * serveur du front (POST /_poad/log, server/routes/_poad/log.post.ts) qui les
 * écrit au format commun. 20 par page au plus, jamais deux fois la même.
 *
 * Ailleurs dans le code : useNuxtApp().$log('warn', 'quelque chose') .
 */
type Level = 'info' | 'warn' | 'error';

export default defineNuxtPlugin((nuxtApp) => {
  const sent = new Set<string>();
  let count = 0;

  const send = (level: Level, msg: string, extra: { kind?: string; stack?: string } = {}) => {
    const key = `${level}|${msg}`;
    if (sent.has(key) || count >= 20) return;
    sent.add(key);
    count++;
    const body = JSON.stringify({ level, msg: String(msg).slice(0, 1000), path: location.pathname, ...extra });
    try {
      const blob = new Blob([body], { type: 'application/json' });
      if (!navigator.sendBeacon?.('/_poad/log', blob)) {
        void fetch('/_poad/log', { method: 'POST', body, headers: { 'content-type': 'application/json' }, keepalive: true }).catch(() => {});
      }
    } catch {
      // Rien : un journal ne doit jamais casser la page
    }
  };

  const describe = (e: unknown): { msg: string; stack?: string } =>
    e instanceof Error ? { msg: `${e.name}: ${e.message}`, stack: e.stack } : { msg: String(e) };

  window.addEventListener('error', (ev) => {
    const d = ev.error ? describe(ev.error) : { msg: ev.message };
    send('error', d.msg, { kind: 'window.error', stack: 'stack' in d ? d.stack : undefined });
  });
  window.addEventListener('unhandledrejection', (ev) => {
    const d = describe(ev.reason);
    send('error', d.msg, { kind: 'unhandledrejection', stack: d.stack });
  });
  nuxtApp.hook('vue:error', (err) => {
    const d = describe(err);
    send('error', d.msg, { kind: 'vue', stack: d.stack });
  });

  return { provide: { log: (level: Level, msg: string) => send(level, msg, { kind: 'app' }) } };
});
