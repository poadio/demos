import { HOME_SIGNED_IN, nextTarget, type AuthState } from './auth';
import type { Location } from './router';

/**
 * Gardes des routes (src/routes.ts), côté navigateur : la session vit dans le
 * navigateur (@poadio/auth-js, localStorage). Tant que la session n'est pas
 * lue, la page attend (indicateur) ; ensuite elle s'affiche, ou l'adresse est
 * remplacée.
 *
 * Une garde n'est qu'un confort d'affichage : ce qui protège les données,
 * c'est le RLS du projet poad, avec le jeton de l'utilisateur.
 *
 *   guard: 'signedIn'                         session + MFA si l'utilisateur a un facteur
 *   guard: { signedIn: true, roles: ['admin'] }  rôle dans app_metadata.roles
 *   guard: { signedIn: true, mfa: false }     sans exiger la MFA (pages /mfa, /reset)
 *   guard: 'signedOut'                        pages de connexion
 *   guard: 'configured'                       exige POAD_URL et POAD_ANON_KEY (sinon /setup)
 */
export type Guard =
  | 'signedIn'
  | 'signedOut'
  | 'configured'
  | { signedIn: true; mfa?: boolean; roles?: string[] };

/** 'ok', 'wait' (session pas encore lue) ou l'adresse où aller */
export type Decision = 'ok' | 'wait' | string;

export function decide(guard: Guard | undefined, s: AuthState, here: Location): Decision {
  if (!guard) return 'ok';
  // Avant la lecture de la session, config n'est pas encore connue : attendre, pas envoyer vers /setup
  if (guard === 'configured') return s.config ? 'ok' : s.ready ? '/setup' : 'wait';
  if (guard === 'signedOut') {
    if (!s.ready) return 'wait';
    if (!s.config) return '/setup';
    if (s.session) return s.needsMfa ? '/mfa' : nextTarget(here.search);
    return 'ok';
  }
  const opts = guard === 'signedIn' ? { mfa: true, roles: undefined } : { mfa: guard.mfa ?? true, roles: guard.roles };
  if (!s.ready || (s.leaving && !s.session)) return 'wait';
  if (!s.config) return '/setup';
  if (!s.session) return `/login?next=${encodeURIComponent(here.path + here.search)}`;
  if (opts.mfa && s.needsMfa) return '/mfa';
  if (opts.roles?.length) {
    const has = (s.user?.app_metadata?.['roles'] as string[] | undefined) ?? [];
    if (!opts.roles.some((r) => has.includes(r))) return HOME_SIGNED_IN;
  }
  return 'ok';
}
