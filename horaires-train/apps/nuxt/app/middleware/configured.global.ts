import { configFrom, useEnvValues } from '~/core/env';

/**
 * Sans POAD_URL ni POAD_ANON_KEY, l'application ne connaît pas son projet poad :
 * ses pages mènent à /setup. Connu dès le serveur (variables lues à la requête).
 */
const NEEDS_CONFIG = /^\/(app|login|mfa|reset)(\/|$)/;

export default defineNuxtRouteMiddleware((to) => {
  if (NEEDS_CONFIG.test(to.path) && !configFrom(useEnvValues().value)) return navigateTo('/setup', { replace: true });
});
