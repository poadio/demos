import { Injectable } from '@angular/core';
import { createClient, type AuthClient, type PoadClient, type StorageClient } from '@poadio/client-js';
import { connectStores } from './stores';

/**
 * Le client du projet poad (@poadio/client-js), à injecter dans les pages :
 *
 *   private readonly poad = inject(Poad);
 *   this.poad.auth.updateUser({ data: { name } });
 *   this.poad.storage.from('documents').upload(path, file);
 *   this.poad.fetch('/functions/v1/hello');
 *
 * Les stores de @poadio/data (tables, fiche courante, liaisons des composants)
 * lisent et écrivent avec ce même client, sous les droits RLS de l'utilisateur :
 * ils se déclarent dans stores.ts.
 *
 * Il est créé au démarrage par AuthService.init(), à partir de env.json
 * (POAD_URL, POAD_ANON_KEY). L'état de la session, en signaux, reste dans
 * AuthService.
 */
@Injectable({ providedIn: 'root' })
export class Poad {
  private instance: PoadClient | null = null;

  /** Crée le client (une fois, au démarrage) */
  connect(url: string, anonKey: string): PoadClient {
    this.instance = createClient(url, anonKey);
    connectStores(this.instance);
    return this.instance;
  }

  get configured(): boolean {
    return this.instance !== null;
  }

  get client(): PoadClient {
    if (!this.instance) throw new Error('poad non configuré (POAD_URL, POAD_ANON_KEY)');
    return this.instance;
  }

  get auth(): AuthClient {
    return this.client.auth;
  }

  get storage(): StorageClient {
    return this.client.storage;
  }

  fetch(input: string | URL, init?: RequestInit): Promise<Response> {
    return this.client.fetch(input, init);
  }
}
