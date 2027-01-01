import { ENV_STATE, rememberEnv } from '~/core/env';

/** Dans le navigateur : les variables reçues avec la page, pour env() hors composant */
export default defineNuxtPlugin({
  name: 'poad-env-client',
  enforce: 'pre',
  setup() {
    rememberEnv(useState<Record<string, string>>(ENV_STATE, () => ({})).value);
  },
});
