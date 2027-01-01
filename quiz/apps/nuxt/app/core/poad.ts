import { ref } from 'vue';
import { createClient } from '@poadio/client-js';
import type { PoadConfig } from './env';
import { connectStores } from './stores';

/** Vrai une fois les stores créés : dans le navigateur seulement (voir components/Pret.vue) */
export const pret = ref(false);

/** Le client du projet et les stores. Pas de compte : on joue avec un pseudo. */
export function connect(config: PoadConfig): void {
  connectStores(createClient(config.url, config.anonKey, { app: config.app }));
  pret.value = true;
}
