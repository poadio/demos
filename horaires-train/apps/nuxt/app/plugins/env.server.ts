import { publicEnv } from '~/core/env.server';
import { ENV_STATE } from '~/core/env';

/**
 * À chaque requête, sur le serveur : variables publiques lues dans
 * l'environnement du processus et dans le projet poad, posées dans l'état de
 * la page (transmis au navigateur avec le rendu). Jamais compilées.
 */
export default defineNuxtPlugin({
  name: 'poad-env',
  enforce: 'pre',
  async setup() {
    useState<Record<string, string>>(ENV_STATE).value = await publicEnv();
  },
});
