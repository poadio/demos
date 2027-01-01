'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { poadToast } from '@poadio/ui-react';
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
import { useI18n } from '@/i18n/client';
import { configFrom, useEnvValues, type PoadConfig } from './env';
import { authMessage } from './messages';
import { connectStores } from './stores';

/** Entrées de /settings qui ne sont pas des fournisseurs OAuth */
const NOT_OAUTH = new Set(['email', 'phone', 'anonymous_users']);

/** Où mène une connexion réussie */
export const HOME_SIGNED_IN = '/app';

/**
 * Session côté navigateur, comme dans le starter Angular : @poadio/auth-js la
 * garde dans localStorage (partagée entre onglets, renouvelée avant échéance).
 * Le serveur Next.js ne la voit pas : les pages protégées le sont par une garde
 * cliente (core/guards.tsx), l'autorisation réelle reste au RLS de poad.
 */
export interface AuthState {
  /** Faux tant que la session (et un éventuel retour de lien e-mail ou OAuth) n'est pas traitée */
  ready: boolean;
  /** Déconnexion en cours : on part vers l'accueil, les gardes n'ont pas à rediriger vers /login */
  leaving: boolean;
  /** POAD_URL, POAD_ANON_KEY… ; null : application pas branchée (page /setup) */
  config: PoadConfig | null;
  /** Le client du projet : poad.auth, poad.storage, poad.from()… (null avant le navigateur) */
  poad: PoadClient | null;
  settings: Settings | null;
  session: Session | null;
  user: User | null;
  claims: AccessClaims | null;
  /** Nom affiché : métadonnées, sinon adresse, sinon « Invité » (session anonyme) */
  displayName: string;
  /** Un facteur TOTP vérifié existe mais la session n'est qu'en aal1 */
  needsMfa: boolean;
  oauthProviders: string[];
  /** Exécute un appel, affiche l'erreur ou le message de succès, renvoie les données */
  run<T>(call: () => Promise<Result<T>>, success?: string): Promise<T | null>;
  fail(error: AuthError): void;
  /** Adresse de retour des e-mails et des fournisseurs OAuth */
  redirect(path?: string): string;
  signOut(): void;
}

const AuthContext = createContext<AuthState | null>(null);

/** Un seul client par page, même si React monte deux fois le fournisseur (mode strict) */
let shared: { key: string; client: PoadClient } | null = null;
function clientFor(config: PoadConfig, locale: string): PoadClient {
  const key = `${config.url}|${config.anonKey}|${config.app}`;
  if (!shared || shared.key !== key) {
    shared?.client.auth.dispose();
    // app : poad.env (variables publiques, en direct) lit celles de ce front
    shared = { key, client: createClient(config.url, config.anonKey, { app: config.app, auth: { locale } }) };
    connectStores(shared.client);
  }
  return shared.client;
}

export function needsMfaFor(session: Session | null): boolean {
  if (!session) return false;
  const claims = decodeJwt(session.access_token) as AccessClaims | null;
  if (!claims || claims.aal !== 'aal1') return false;
  return (session.user?.factors ?? []).some((f) => f.status === 'verified');
}

/** ?next= d'une URL, s'il est local ; sinon la page d'accueil connectée */
export function nextTarget(search: string | URLSearchParams | null | undefined): string {
  const next = new URLSearchParams(search ?? '').get('next');
  return next && next.startsWith('/') && !next.startsWith('//') ? next : HOME_SIGNED_IN;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const values = useEnvValues();
  const { t, locale } = useI18n();
  const config = useMemo(() => configFrom(values), [values]);
  const router = useRouter();
  const pathname = usePathname();
  const path = useRef(pathname);
  path.current = pathname;
  const tRef = useRef(t);
  tRef.current = t;

  const [ready, setReady] = useState(false);
  const [poad, setPoad] = useState<PoadClient | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [leaving, setLeaving] = useState(false);

  // Arrivé à l'accueil après une déconnexion : les gardes reprennent la main
  useEffect(() => {
    if (pathname === '/') setLeaving(false);
  }, [pathname]);

  const fail = useCallback((error: AuthError) => {
    const { title, detail } = authMessage(error, tRef.current);
    poadToast.error(title, detail);
  }, []);

  // Le client n'existe que dans le navigateur : localStorage, URL de retour
  useEffect(() => {
    if (!config) {
      setReady(true);
      return;
    }
    const client = clientFor(config, locale);
    setPoad(client);
    let alive = true;
    const off = client.auth.onChange((event: AuthEvent, s: Session | null) => {
      if (!alive) return;
      setSession(s);
      const url = path.current;
      if (event === 'SIGNED_OUT') {
        // Vers l'accueil ; sans ce drapeau, la garde de la page quittée
        // enverrait d'abord vers /login
        setLeaving(url !== '/');
        router.replace('/');
        return;
      }
      if (event === 'SIGNED_IN') setLeaving(false);
      if (event === 'PASSWORD_RECOVERY') router.replace('/reset');
      else if (event === 'MFA_VERIFIED' && url.startsWith('/mfa')) router.replace(HOME_SIGNED_IN);
      // Connexion depuis la page de démarrage (retour de lien e-mail) ; depuis
      // /login, c'est la garde <SignedOut> qui mène à ?next=
      else if (event === 'SIGNED_IN' && url === '/') router.replace(needsMfaFor(s) ? '/mfa' : HOME_SIGNED_IN);
    });
    void (async () => {
      // Traite un retour de lien e-mail ou de fournisseur OAuth présent dans l'URL
      await client.auth.ready();
      if (!alive) return;
      setSession(client.auth.session);
      setReady(true);
      if (client.auth.urlError) poadToast.error(tRef.current('auth.rejected'), client.auth.urlError.message);
      if (client.auth.urlEvent === 'PASSWORD_RECOVERY') router.replace('/reset');
      const s = await client.auth.settings();
      if (!alive) return;
      if (s.data) setSettings(s.data);
      else poadToast.error(tRef.current('auth.unreachable'), `${config.url} : ${s.error.message}`);
    })();
    return () => {
      alive = false;
      off();
    };
    // locale : seulement à la création du client (langue des e-mails)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config, router]);

  const run = useCallback(
    async <T,>(call: () => Promise<Result<T>>, success?: string): Promise<T | null> => {
      const r = await call();
      if (r.error) {
        fail(r.error as AuthError);
        return null;
      }
      if (success) poadToast.success(success);
      return r.data;
    },
    [fail],
  );

  const value = useMemo<AuthState>(() => {
    const user = session?.user ?? null;
    const claims = session ? (decodeJwt(session.access_token) as AccessClaims | null) : null;
    const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
    const displayName = user ? (meta['name'] as string) || (meta['full_name'] as string) || user.email || t('common.guest') : '';
    return {
      ready,
      leaving,
      config,
      poad,
      settings,
      session,
      user,
      claims,
      displayName,
      needsMfa: needsMfaFor(session),
      oauthProviders: Object.entries(settings?.external ?? {})
        .filter(([name, on]) => on && !NOT_OAUTH.has(name))
        .map(([name]) => name),
      run,
      fail,
      redirect: (p = '/') => new URL(p, window.location.origin).toString(),
      signOut: () => {
        if (poad) void run(() => poad.auth.signOut());
      },
    };
  }, [ready, leaving, config, poad, settings, session, run, fail, t]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Tout l'état d'authentification */
export function useAuth(): AuthState {
  const v = useContext(AuthContext);
  if (!v) throw new Error('useAuth : AuthProvider manquant');
  return v;
}

/** La session (null : déconnecté ou pas encore lue, voir useAuth().ready) */
export const useSession = (): Session | null => useAuth().session;

/** L'utilisateur connecté, ou null */
export const useUser = (): User | null => useAuth().user;

/**
 * Le client du projet, une fois prêt :
 *   const poad = usePoad();
 *   await poad.from('notes').find();
 *   await poad.storage.from('documents').upload(path, file);
 */
export function usePoad(): PoadClient {
  const { poad } = useAuth();
  if (!poad) throw new Error('poad non configuré (POAD_URL, POAD_ANON_KEY) ou pas encore prêt');
  return poad;
}
