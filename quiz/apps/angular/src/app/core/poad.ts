import { Injectable } from '@angular/core';
import { createClient } from '@poadio/client-js';
import { loadConfig } from './config';
import { connectStores } from './stores';

/** Le client du projet poad, créé au démarrage à partir de env.json, et les stores. Pas de compte : on joue avec un pseudo. */
@Injectable({ providedIn: 'root' })
export class Poad {
  configured = false;

  connect(): void {
    const config = loadConfig();
    if (!config) return;
    connectStores(createClient(config.url, config.anonKey));
    this.configured = true;
  }
}
