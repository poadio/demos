import { configFrom, useEnvValues } from '~/core/env';
import { connect } from '~/core/poad';

/** Dans le navigateur, APRÈS l'hydratation : il retrouve d'abord la page telle que le serveur l'a rendue */
export default defineNuxtPlugin({
  name: 'poad',
  dependsOn: ['poad-env-client'],
  setup(nuxtApp) {
    const config = configFrom(useEnvValues().value);
    if (config) nuxtApp.hook('app:mounted', () => connect(config));
  },
});
