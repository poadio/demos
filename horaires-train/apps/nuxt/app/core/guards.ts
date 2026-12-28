import { computed, watchEffect, type ComputedRef } from 'vue';
import { HOME_SIGNED_IN, nextTarget, useAuth } from './auth';

/**
 * Gardes des pages, côté navigateur : la session vit dans le navigateur
 * (@poadio/auth-js, localStorage), le serveur ne la connaît pas. Tant que la
 * session n'est pas lue (et pendant le rendu serveur), la garde affiche un
 * indicateur ; ensuite elle montre la page, ou remplace l'URL.
 *
 * Une garde n'est qu'un confort d'affichage : ce qui protège les données,
 * c'est le RLS du projet poad, avec le jeton de l'utilisateur.
 *
 *   <SignedIn>…</SignedIn>                       session + MFA si l'utilisateur a un facteur
 *   <SignedIn :roles="['admin']">…</SignedIn>    rôle dans app_metadata.roles
 *   <SignedIn :mfa="false">…</SignedIn>          sans exiger la MFA (pages /mfa, /reset)
 *   <SignedOut>…</SignedOut>                     pages de connexion
 * (POAD_URL et POAD_ANON_KEY manquants : app/middleware/configured.global.ts mène à /setup)
 */
type Decision = 'wait' | 'ok' | string;

function follow(decision: ComputedRef<Decision>): ComputedRef<boolean> {
  watchEffect(() => {
    const d = decision.value;
    if (import.meta.client && d !== 'wait' && d !== 'ok') void navigateTo(d, { replace: true });
  });
  return computed(() => decision.value === 'ok');
}

export function useSignedIn(props: { mfa?: boolean; roles?: string[] }): ComputedRef<boolean> {
  const auth = useAuth();
  const route = useRoute();
  return follow(
    computed(() => {
      if (!auth.ready || (auth.leaving && !auth.session)) return 'wait';
      if (!auth.config) return '/setup';
      if (!auth.session) return `/login?next=${encodeURIComponent(route.fullPath)}`;
      if (props.mfa !== false && auth.needsMfa) return '/mfa';
      if (props.roles?.length) {
        const has = (auth.user?.app_metadata?.['roles'] as string[] | undefined) ?? [];
        if (!props.roles.some((r) => has.includes(r))) return HOME_SIGNED_IN;
      }
      return 'ok';
    }),
  );
}

/** Pages de connexion : inutiles une fois connecté (mène à ?next=, ou à /mfa) */
export function useSignedOut(): ComputedRef<boolean> {
  const auth = useAuth();
  const route = useRoute();
  return follow(
    computed(() => {
      if (!auth.ready) return 'wait';
      if (!auth.config) return '/setup';
      if (auth.session) return auth.needsMfa ? '/mfa' : nextTarget(route.query['next']);
      return 'ok';
    }),
  );
}
