import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthService, HOME_SIGNED_IN } from './auth.service';

/** Exige public/poad.json ; sinon, page d'aide à la configuration */
export const configured: CanActivateFn = () => (inject(AuthService).config() ? true : inject(Router).parseUrl('/setup'));

/**
 * Exige une session. Avec mfa (défaut), exige aussi la vérification en deux
 * étapes quand l'utilisateur a un facteur ; avec roles, l'un de ces rôles
 * (app_metadata.roles, attribués côté serveur).
 */
export const signedIn =
  (options: { mfa?: boolean; roles?: string[] } = {}): CanActivateFn =>
  (_route, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    if (!auth.config()) return router.parseUrl('/setup');
    if (!auth.session()) return router.createUrlTree(['/login'], { queryParams: { next: state.url } });
    if (options.mfa !== false && auth.needsMfa()) return router.parseUrl('/mfa');
    if (options.roles?.length) {
      const roles = (auth.user()?.app_metadata?.['roles'] as string[] | undefined) ?? [];
      if (!options.roles.some((r) => roles.includes(r))) return router.parseUrl(HOME_SIGNED_IN);
    }
    return true;
  };

/** Pages de connexion : inutiles une fois connecté */
export const signedOut: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (!auth.config()) return inject(Router).parseUrl('/setup');
  return auth.session() ? inject(Router).parseUrl(auth.needsMfa() ? '/mfa' : HOME_SIGNED_IN) : true;
};
