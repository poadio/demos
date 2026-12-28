import { poadToast } from '@poadio/ui-elements';
import {
  createClient,
  decodeJwt,
  type AccessClaims,
  type AuthError,
  type AuthEvent,
  type PoadClient,
  type Result,
  type Session,
  type Settings,
  type User,
} from '@poadio/client-js';
import { locale, t } from '../i18n';
import { loadConfig, type PoadConfig } from './env';
import { log, setLogContext } from './log';
import { authMessage } from './messages';
import { current, navigate } from './router';
import { store } from './store';
import { connectStores } from './stores';

/** Entrées de /settings qui ne sont pas des fournisseurs OAuth */
const NOT_OAUTH = new Set(['email', 'phone', 'anonymous_users']);

/** Où mène une connexion réussie */
export const HOME_SIGNED_IN = '/app';

/**
 * Session côté navigateur : @poadio/auth-js la garde dans localStorage
 * (partagée entre onglets, renouvelée avant échéance, retour des liens e-mail
 * et d'OAuth traité au chargement). Les gardes des routes (core/guards.ts) la
 * lisent ; ce qui protège les données, c'est le RLS du projet poad.
 *
 *   import { auth, poad } from '@/core/auth';
 *   auth.get().user                 // null si déconnecté
 *   auth.subscribe((s) => …)        // à chaque changement
 *   poad().from('notes').find()     // le client du projet
 */
export interface AuthState {
  /** Faux tant que la session (et un éventuel retour de lien e-mail ou OAuth) n'est pas traitée */
  ready: boolean;
  /** Déconnexion en cours : on part vers l'accueil, les gardes n'ont pas à rediriger vers /login */
  leaving: boolean;
  /** POAD_URL, POAD_ANON_KEY… ; null : application pas branchée (page /setup) */
  config: PoadConfig | null;
  settings: Settings | null;
  session: Session | null;
  user: User | null;
  claims: AccessClaims | null;
  /** Nom affiché : métadonnées, sinon adresse, sinon « Invité » (session anonyme) */
  displayName: string;
  /** Un facteur TOTP vérifié existe mais la session n'est qu'en aal1 */
  needsMfa: boolean;
  oauthProviders: string[];
}

export const auth = store<AuthState>(derive({ ready: false, leaving: false, config: null, settings: null, session: null }));

let client: PoadClient | null = null;

/** Le client du projet : poad().auth, poad().storage, poad().from()… */
export function poad(): PoadClient {
  if (!client) throw new Error('poad non configuré (POAD_URL, POAD_ANON_KEY)');
  return client;
}

export function needsMfaFor(session: Session | null): boolean {
  if (!session) return false;
  const claims = decodeJwt(session.access_token) as AccessClaims | null;
  if (!claims || claims.aal !== 'aal1') return false;
  return (session.user?.factors ?? []).some((f) => f.status === 'verified');
}

/** ?next= d'une URL, s'il est local ; sinon la page d'accueil connectée */
export function nextTarget(search: string): string {
  const next = new URLSearchParams(search).get('next');
  return next && next.startsWith('/') && !next.startsWith('//') ? next : HOME_SIGNED_IN;
}

type Base = Pick<AuthState, 'ready' | 'leaving' | 'config' | 'settings' | 'session'>;

function derive(b: Base): AuthState {
  const user = b.session?.user ?? null;
  const claims = b.session ? (decodeJwt(b.session.access_token) as AccessClaims | null) : null;
  const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
  const displayName = user ? (meta['name'] as string) || (meta['full_name'] as string) || user.email || t('common.guest') : '';
  return {
    ...b,
    user,
    claims,
    displayName,
    needsMfa: needsMfaFor(b.session),
    oauthProviders: Object.entries(b.settings?.external ?? {})
      .filter(([name, on]) => on && !NOT_OAUTH.has(name))
      .map(([name]) => name),
  };
}

function patch(p: Partial<Base>): void {
  const s = auth.get();
  const next = derive({ ready: s.ready, leaving: s.leaving, config: s.config, settings: s.settings, session: s.session, ...p });
  setLogContext({ user_id: next.user?.id ?? null, role: next.claims?.role ?? null });
  auth.set(next);
}

export function fail(error: AuthError): void {
  const { title, detail } = authMessage(error);
  poadToast.error(title, detail);
  log.warn(`auth: ${error.code ?? 'error'}`, { event: 'auth_error', status: error.status ?? null });
}

/** Exécute un appel, affiche l'erreur ou le message de succès, renvoie les données (null : échec) */
export async function run<T>(call: () => Promise<Result<T>>, success?: string): Promise<T | null> {
  const r = await call();
  if (r.error) {
    fail(r.error as AuthError);
    return null;
  }
  if (success) poadToast.success(success);
  return r.data;
}

/** Adresse de retour des e-mails et des fournisseurs OAuth */
export const redirectUrl = (path = '/'): string => new URL(path, location.origin).toString();

export function signOut(): void {
  if (client) void run(() => poad().auth.signOut());
}

/** Au démarrage (main.ts) : crée le client, lit la session et traite un retour de lien dans l'URL */
export async function initAuth(): Promise<void> {
  const config = loadConfig();
  if (!config) {
    patch({ ready: true, config: null });
    return;
  }
  // app : poad.env (variables publiques, en direct) lit celles de ce front
  client = createClient(config.url, config.anonKey, { app: config.app, auth: { locale: locale.get() } });
  connectStores(client);
  patch({ config });
  // Arrivé à l'accueil après une déconnexion : les gardes reprennent la main
  current.subscribe((loc) => {
    if (loc.path === '/' && auth.get().leaving) patch({ leaving: false });
  });
  client.auth.onChange((event: AuthEvent, s: Session | null) => {
    const url = current.get().path;
    log.info(`auth: ${event}`, { event: 'auth' });
    if (event === 'SIGNED_OUT') {
      // Vers l'accueil ; sans ce drapeau, la garde de la page quittée enverrait d'abord vers /login
      patch({ session: s, leaving: url !== '/' });
      navigate('/', true);
      return;
    }
    patch({ session: s, ...(event === 'SIGNED_IN' ? { leaving: false } : {}) });
    if (event === 'PASSWORD_RECOVERY') navigate('/reset', true);
    else if (event === 'MFA_VERIFIED' && url.startsWith('/mfa')) navigate(HOME_SIGNED_IN, true);
    // Connexion depuis la page de démarrage (retour de lien e-mail) ; depuis
    // /login, c'est la garde signedOut qui mène à ?next=
    else if (event === 'SIGNED_IN' && url === '/') navigate(needsMfaFor(s) ? '/mfa' : HOME_SIGNED_IN, true);
  });
  await client.auth.ready();
  patch({ session: client.auth.session, ready: true });
  if (client.auth.urlError) poadToast.error(t('auth.rejected'), client.auth.urlError.message);
  if (client.auth.urlEvent === 'PASSWORD_RECOVERY') navigate('/reset', true);
  void client.auth.settings().then((s) => {
    if (s.data) patch({ settings: s.data });
    else {
      poadToast.error(t('auth.unreachable'), `${config.url} : ${s.error.message}`);
      log.error(`poad unreachable: ${s.error.message}`, { event: 'settings' });
    }
  });
}
