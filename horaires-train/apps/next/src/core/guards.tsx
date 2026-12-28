'use client';
import { useEffect, type ReactNode } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { PoadSpinner } from '@poadio/ui-react';
import { HOME_SIGNED_IN, nextTarget, useAuth } from './auth';

/**
 * Gardes des pages, côté navigateur : la session vit dans le navigateur
 * (@poadio/auth-js, localStorage), le serveur Next.js ne la connaît pas.
 * Tant que la session n'est pas lue, la garde affiche un indicateur ; ensuite
 * elle montre la page, ou remplace l'URL (router.replace).
 *
 * Une garde n'est qu'un confort d'affichage : ce qui protège les données,
 * c'est le RLS du projet poad, avec le jeton de l'utilisateur.
 *
 *   <SignedIn>…</SignedIn>                       session + MFA si l'utilisateur a un facteur
 *   <SignedIn roles={['admin']}>…</SignedIn>     rôle dans app_metadata.roles
 *   <SignedIn mfa={false}>…</SignedIn>           sans exiger la MFA (pages /mfa, /reset)
 *   <SignedOut>…</SignedOut>                     pages de connexion
 *   <Configured>…</Configured>                   exige POAD_URL et POAD_ANON_KEY (sinon /setup)
 *   <Ready>…</Ready>                             page ouverte à tous qui lit des stores
 */
type Decision = 'wait' | 'ok' | string;

function useRedirect(decision: Decision): boolean {
  const router = useRouter();
  const redirect = decision !== 'wait' && decision !== 'ok';
  useEffect(() => {
    if (redirect) router.replace(decision);
  }, [redirect, decision, router]);
  return decision === 'ok';
}

export function Pending() {
  return (
    <div className="pending" role="status" aria-busy="true">
      <PoadSpinner size={22} />
    </div>
  );
}

export function SignedIn({ mfa = true, roles, children }: { mfa?: boolean; roles?: string[]; children: ReactNode }) {
  const auth = useAuth();
  const pathname = usePathname();
  const search = useSearchParams();
  let decision: Decision = 'ok';
  if (!auth.ready || (auth.leaving && !auth.session)) decision = 'wait';
  else if (!auth.config) decision = '/setup';
  else if (!auth.session) {
    const here = pathname + (search.size ? `?${search.toString()}` : '');
    decision = `/login?next=${encodeURIComponent(here)}`;
  } else if (mfa && auth.needsMfa) decision = '/mfa';
  else if (roles?.length) {
    const has = (auth.user?.app_metadata?.['roles'] as string[] | undefined) ?? [];
    if (!roles.some((r) => has.includes(r))) decision = HOME_SIGNED_IN;
  }
  return useRedirect(decision) ? <>{children}</> : <Pending />;
}

/** Pages de connexion : inutiles une fois connecté (mène à ?next=, ou à /mfa) */
export function SignedOut({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const search = useSearchParams();
  let decision: Decision = 'ok';
  if (!auth.ready) decision = 'wait';
  else if (!auth.config) decision = '/setup';
  else if (auth.session) decision = auth.needsMfa ? '/mfa' : nextTarget(search);
  return useRedirect(decision) ? <>{children}</> : <Pending />;
}

export function Configured({ children }: { children: ReactNode }) {
  const auth = useAuth();
  // La configuration est connue dès le rendu serveur : pas d'attente
  return useRedirect(auth.config ? 'ok' : '/setup') ? <>{children}</> : <Pending />;
}

/** Page ouverte à tous, une fois le projet joint : les stores existent (src/core/stores.ts) */
export function Ready({ children }: { children: ReactNode }) {
  const auth = useAuth();
  return <Configured>{auth.ready && auth.poad ? children : <Pending />}</Configured>;
}
