import { createClient } from '@poadio/client-js';
import { loadConfig } from './env';
import { connectStores } from './stores';

/** Au démarrage (main.ts) : le client du projet, et les stores. Faux : l'application ne connaît pas son projet poad. */
export function connect(): boolean {
  const config = loadConfig();
  if (!config) return false;
  connectStores(createClient(config.url, config.anonKey, { app: config.app }));
  return true;
}
