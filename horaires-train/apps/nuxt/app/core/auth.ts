import { computed, reactive, ref, shallowRef } from 'vue';
import type { Router } from 'vue-router';
import { poadToast } from '@poadio/ui-vue';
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
import type { Translate } from '~/i18n';
import { useI18n } from '~/i18n/use-i18n';
import { configFrom, useEnvValues, type PoadConfig } from './env';
import { authMessage } from './messages';
import { connectStores } from './stores';

/** Entrées de /settings qui ne sont pas des fournisseurs OAuth */
const NOT_OAUTH = new Set(['email', 'phone', 'anonymous_users']);

/** Où mène une connexion réussie */
export const HOME_SIGNED_IN = '/app';

/**
 * Session côté navigateur, comme dans les starters Angular et Next.js :
 * @poadio/auth-js la garde dans localStorage (partagée entre onglets,
 * renouvelée avant échéance). Le serveur Nitro ne la voit pas : il rend les
 * pages protégées avec un indicateur, et les gardes (<SignedIn>, <SignedOut>)
 * décident dans le navigateur. L'autorisation réelle reste au RLS de poad.
 *
 * L'état ci-dessous n'est rempli que dans le navigateur (app/plugins/auth.client.ts) :
 * sur le serveur, il reste vide (ready = false, pas de session) pour toutes les requêtes.
 */
const ready = ref(false);
const leaving = ref(false);
const poad = shallowRef<PoadClient | null>(null);
const session = shallowRef<Session | null>(null);
const settings = shallowRef<Settings | null>(null);
/** Traduction courante, pour les messages d'erreur émis hors composant */
let tr: Translate = (k) => k;

export function needsMfaFor(s: Session | null): boolean {
  if (!s) return false;
  const claims = decodeJwt(s.access_token) as AccessClaims | null;
  if (!claims || claims.aal !== 'aal1') return false;
  return (s.user?.factors ?? []).some((f) => f.status === 'verified');
}

/** ?next= d'une URL, s'il est local ; sinon la page d'accueil connectée */
export function nextTarget(next: unknown): string {
  const v = Array.isArray(next) ? next[0] : next;
  return typeof v === 'string' && v.startsWith('/') && !v.startsWith('//') ? v : HOME_SIGNED_IN;
}

function fail(error: AuthError): void {
  const { title, detail } = authMessage(error, tr);
  poadToast.error(title, detail);
}

/** Exécute un appel, affiche l'erreur ou le message de succès, renvoie les données */
async function run<T>(call: () => Promise<Result<T>>, success?: string): Promise<T | null> {
  const r = await call();
  if (r.error) {
    fail(r.error as AuthError);
    return null;
  }
  if (success) poadToast.success(success);
  return r.data;
}

/**
 * Démarre la session dans le navigateur, après l'hydratation (appelé par
 * app/plugins/auth.client.ts) : client du projet, retour de lien e-mail ou
 * OAuth présent dans l'URL, écoute des changements de session.
 */
export async function startAuth(config: PoadConfig | null, opts: { locale: string; t: () => Translate; router: Router }): Promise<void> {
  tr = (k, p) => opts.t()(k, p);
  if (!config) {
    ready.value = true;
    return;
  }
  // app : poad.env (variables publiques, en direct) lit celles de ce front
  const client = createClient(config.url, config.anonKey, { app: config.app, auth: { locale: opts.locale } });
  poad.value = client;
  connectStores(client);
  const { router } = opts;
  const path = () => router.currentRoute.value.path;
  client.auth.onChange((event: AuthEvent, s: Session | null) => {
    session.value = s;
    const url = path();
    if (event === 'SIGNED_OUT') {
      // Vers l'accueil ; sans ce drapeau, la garde de la page quittée enverrait d'abord vers /login
      leaving.value = url !== '/';
      void router.replace('/');
      return;
    }
    if (event === 'SIGNED_IN') leaving.value = false;
    if (event === 'PASSWORD_RECOVERY') void router.replace('/reset');
    else if (event === 'MFA_VERIFIED' && url.startsWith('/mfa')) void router.replace(HOME_SIGNED_IN);
    // Connexion depuis la page de démarrage (retour de lien e-mail) ; depuis
    // /login, c'est la garde <SignedOut> qui mène à ?next=
    else if (event === 'SIGNED_IN' && url === '/') void router.replace(needsMfaFor(s) ? '/mfa' : HOME_SIGNED_IN);
  });
  // Arrivé à l'accueil après une déconnexion : les gardes reprennent la main
  router.afterEach((to) => {
    if (to.path === '/') leaving.value = false;
  });
  // Traite un retour de lien e-mail ou de fournisseur OAuth présent dans l'URL
  await client.auth.ready();
  session.value = client.auth.session;
  ready.value = true;
  if (client.auth.urlError) poadToast.error(tr('auth.rejected'), client.auth.urlError.message);
  if (client.auth.urlEvent === 'PASSWORD_RECOVERY') void router.replace('/reset');
  const s = await client.auth.settings();
  if (s.data) settings.value = s.data;
  else poadToast.error(tr('auth.unreachable'), `${config.url} : ${s.error.message}`);
}

/**
 * Tout l'état d'authentification, dans un composant :
 *   const auth = useAuth();   auth.user, auth.session, auth.poad, auth.signOut()…
 */
export function useAuth() {
  const values = useEnvValues();
  const { t } = useI18n();
  const config = computed(() => configFrom(values.value));
  const user = computed<User | null>(() => session.value?.user ?? null);
  const claims = computed(() => (session.value ? (decodeJwt(session.value.access_token) as AccessClaims | null) : null));
  return reactive({
    /** Faux tant que la session (et un éventuel retour de lien e-mail ou OAuth) n'est pas traitée */
    ready,
    /** Déconnexion en cours : on part vers l'accueil, les gardes n'ont pas à rediriger vers /login */
    leaving,
    /** POAD_URL, POAD_ANON_KEY… ; null : application pas branchée (page /setup) */
    config,
    /** Le client du projet : poad.auth, poad.storage, poad.from()… (null avant le navigateur) */
    poad,
    settings,
    session,
    user,
    claims,
    /** Nom affiché : métadonnées, sinon adresse, sinon « Invité » (session anonyme) */
    displayName: computed(() => {
      const u = user.value;
      if (!u) return '';
      const meta = (u.user_metadata ?? {}) as Record<string, unknown>;
      return (meta['name'] as string) || (meta['full_name'] as string) || u.email || t('common.guest');
    }),
    /** Un facteur TOTP vérifié existe mais la session n'est qu'en aal1 */
    needsMfa: computed(() => needsMfaFor(session.value)),
    oauthProviders: computed(() =>
      Object.entries(settings.value?.external ?? {})
        .filter(([name, on]) => on && !NOT_OAUTH.has(name))
        .map(([name]) => name),
    ),
    run,
    fail,
    /** Adresse de retour des e-mails et des fournisseurs OAuth */
    redirect: (p = '/') => new URL(p, window.location.origin).toString(),
    signOut: () => {
      const client = poad.value;
      if (client) void run(() => client.auth.signOut());
    },
  });
}

export type AuthState = ReturnType<typeof useAuth>;

/** La session (null : déconnecté ou pas encore lue) */
export const useSession = () => computed(() => session.value);

/** L'utilisateur connecté, ou null */
export const useUser = () => computed(() => session.value?.user ?? null);

/**
 * Le client du projet, une fois prêt (dans le navigateur) :
 *   const poad = usePoad();
 *   await poad.from('notes').find();
 *   await poad.storage.from('documents').upload(path, file);
 */
export function usePoad(): PoadClient {
  if (!poad.value) throw new Error('poad non configuré (POAD_URL, POAD_ANON_KEY) ou pas encore prêt');
  return poad.value;
}
