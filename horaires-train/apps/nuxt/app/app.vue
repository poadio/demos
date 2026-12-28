<script setup lang="ts">
import { PoadToast, UI_FR, provideUiI18n } from '@poadio/ui-vue';
import { APP } from '~/app.meta';
import type { MessageKey } from '~/i18n';
import { INTL } from '~/i18n';
import { useI18n } from '~/i18n/use-i18n';

/**
 * Racine : langue des composants (@poadio/ui-vue, catalogue UI_FR),
 * <html lang>, titre de l'onglet (definePageMeta({ title: 'title.account' })
 * d'une page, traduit), toasts.
 */
const { locale, t } = useI18n();
const route = useRoute();
provideUiI18n({ locale: () => INTL[locale.value], messages: UI_FR });

useHead({
  htmlAttrs: { lang: locale },
  title: () => {
    const key = route.meta['title'] as MessageKey | undefined;
    return key ? t(key) : '';
  },
  titleTemplate: (title?: string) => (title ? `${title} · ${APP.name}` : APP.name),
});
</script>

<template>
  <NuxtPage />
  <PoadToast position="bottom-right" />
</template>
