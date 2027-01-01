import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { PoadToastService } from '@poadio/ui-angular';
import {
  decodeJwt,
  type AuthError,
  type AuthEvent,
  type Result,
  type Session,
  type Settings,
} from '@poadio/client-js';
import { loadConfig, type PoadConfig } from './config';
import { log, setLogContext } from './log';
import { authMessage } from './messages';
import { Poad } from './poad';

/** Entrées de /settings qui ne sont pas des fournisseurs OAuth */
const NOT_OAUTH = new Set(['email', 'phone', 'anonymous_users']);

/** Où mène une connexion réussie */
export const HOME_SIGNED_IN = '/app';

/**
 * État d'authentification de l'application, en signaux. Le client lui-même
 * (poad.auth, poad.storage…) est le service Poad (core/poad.ts).
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly router = inject(Router);
  private readonly toast = inject(PoadToastService);

  private readonly poad = inject(Poad);
  readonly config = signal<PoadConfig | null>(null);
  readonly settings = signal<Settings | null>(null);
  readonly session = signal<Session | null>(null);

  readonly user = computed(() => this.session()?.user ?? null);
  readonly claims = computed(() => {
    const s = this.session();
    return s ? decodeJwt(s.access_token) : null;
  });
  /** Nom affiché : métadonnées, sinon adresse, sinon « Invité » (session anonyme) */
  readonly displayName = computed(() => {
    const u = this.user();
    if (!u) return '';
    const meta = u.user_metadata ?? {};
    return (meta['name'] as string) || (meta['full_name'] as string) || u.email || 'Invité';
  });
  /** Un facteur TOTP vérifié existe mais la session n'est qu'en aal1 */
  readonly needsMfa = computed(() => {
    const claims = this.claims();
    if (!claims || claims.aal !== 'aal1') return false;
    return (this.user()?.factors ?? []).some((f) => f.status === 'verified');
  });
  readonly oauthProviders = computed(() =>
    Object.entries(this.settings()?.external ?? {})
      .filter(([name, on]) => on && !NOT_OAUTH.has(name))
      .map(([name]) => name)
  );

  constructor() {
    // Chaque ligne de journal du navigateur porte l'utilisateur connecté (jamais son jeton)
    effect(() => setLogContext({ user_id: this.user()?.id ?? null, role: this.claims()?.role ?? null }));
  }

  /** Appelé avant la première navigation (provideAppInitializer) */
  async init(): Promise<void> {
    const config = loadConfig();
    this.config.set(config);
    if (!config) return;
    const client = this.poad.connect(config.url, config.anonKey).auth;
    client.onChange((event, session) => {
      this.session.set(session);
      this.route(event);
    });
    // Traite un retour de lien e-mail ou de fournisseur OAuth présent dans l'URL
    await client.ready();
    this.session.set(client.session);
    if (client.urlError) this.toast.error('Connexion refusée', client.urlError.message);
    if (client.urlEvent === 'PASSWORD_RECOVERY') void this.router.navigateByUrl('/reset');
    const s = await client.settings();
    if (s.data) this.settings.set(s.data);
    else this.toast.error('Projet poad injoignable', `${config.url} : ${s.error.message}`);
  }

  /** Exécute un appel, affiche l'erreur ou le message de succès, renvoie les données */
  async run<T>(call: () => Promise<Result<T>>, success?: string): Promise<T | null> {
    const r = await call();
    if (r.error) {
      this.fail(r.error);
      return null;
    }
    if (success) this.toast.success(success);
    return r.data;
  }

  fail(error: AuthError): void {
    const { title, detail } = authMessage(error);
    this.toast.error(title, detail);
    log.warn(`auth: ${error.code ?? 'error'}`, { event: 'auth_error', status: error.status ?? null });
  }

  /** Adresse de retour des e-mails et des fournisseurs OAuth */
  redirect(path = '/'): string {
    return new URL(path, window.location.origin).toString();
  }

  signOut(): void {
    void this.run(() => this.poad.auth.signOut());
  }

  private route(event: AuthEvent): void {
    const url = this.router.url;
    if (event === 'SIGNED_OUT') void this.router.navigateByUrl('/');
    else if (event === 'PASSWORD_RECOVERY') void this.router.navigateByUrl('/reset');
    else if (event === 'SIGNED_IN' && (url.startsWith('/login') || url === '/')) {
      // Retour vers la page demandée avant la connexion (?next=), si elle est locale
      const next = new URL(url, window.location.origin).searchParams.get('next');
      const target = next && next.startsWith('/') && !next.startsWith('//') ? next : HOME_SIGNED_IN;
      void this.router.navigateByUrl(this.needsMfa() ? '/mfa' : target);
    }
    else if (event === 'MFA_VERIFIED' && url.startsWith('/mfa')) void this.router.navigateByUrl(HOME_SIGNED_IN);
  }
}
