import { startAuth } from '~/core/auth';
import { configFrom, useEnvValues } from '~/core/env';
import { useI18n } from '~/i18n/use-i18n';

/**
 * Session dans le navigateur, démarrée APRÈS l'hydratation : le serveur a
 * rendu la page sans session (indicateur des gardes), le navigateur doit
 * d'abord la retrouver telle quelle.
 */
export default defineNuxtPlugin({
  name: 'poad-auth',
  dependsOn: ['poad-env-client'],
  setup(nuxtApp) {
    const config = configFrom(useEnvValues().value);
    const i18n = useI18n();
    const router = useRouter();
    nuxtApp.hook('app:mounted', () => {
      // locale : langue des e-mails envoyés par le service auth
      void startAuth(config, { locale: i18n.locale.value, t: () => i18n.t, router });
    });
  },
});
