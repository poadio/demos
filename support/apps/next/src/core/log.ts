'use client';
import { useEffect } from 'react';

/**
 * Erreurs du navigateur dans le puits de logs du projet poad : erreurs non
 * rattrapées, promesses rejetées (dont celles du rendu React), envoyées au
 * serveur du front (POST /_poad/log, src/app/%5Fpoad/log/route.ts) qui les
 * écrit au format commun. 20 par page au plus, jamais deux fois la même.
 *
 * Ailleurs dans le code : import { log } from '@/core/log'; log('warn', 'quelque chose').
 */
export type BrowserLevel = 'info' | 'warn' | 'error';

const sent = new Set<string>();
let count = 0;

function send(level: BrowserLevel, msg: string, extra: { kind?: string; stack?: string } = {}) {
  if (typeof window === 'undefined') return;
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
}

/** Une ligne de l'application dans le puits de logs (source: 'browser') */
export const log = (level: BrowserLevel, msg: string): void => send(level, msg, { kind: 'app' });

const describe = (e: unknown): { msg: string; stack?: string } =>
  e instanceof Error ? { msg: `${e.name}: ${e.message}`, stack: e.stack } : { msg: String(e) };

/** Branché une fois, dans src/app/providers.tsx */
export function BrowserLogs() {
  useEffect(() => {
    const onError = (ev: ErrorEvent) => {
      const d = ev.error ? describe(ev.error) : { msg: ev.message, stack: undefined };
      send('error', d.msg, { kind: 'window.error', stack: d.stack });
    };
    const onRejection = (ev: PromiseRejectionEvent) => {
      const d = describe(ev.reason);
      send('error', d.msg, { kind: 'unhandledrejection', stack: d.stack });
    };
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, []);
  return null;
}
