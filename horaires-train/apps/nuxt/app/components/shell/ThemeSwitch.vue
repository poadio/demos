<script setup lang="ts">
import { PoadIcon } from '@poadio/ui-vue';
import { useTheme } from '~/core/theme';
import { useT } from '~/i18n/use-i18n';

/** Bascule clair / sombre */
const theme = useTheme();
const t = useT();
</script>

<template>
  <div class="theme-switch" role="group" :aria-label="t('common.theme')">
    <button type="button" :class="theme.dark.value ? '' : 'is-on'" :aria-label="t('common.themeLight')" :aria-pressed="!theme.dark.value" @click="theme.set(false)">
      <PoadIcon name="sun" :size="14" />
    </button>
    <button type="button" :class="theme.dark.value ? 'is-on' : ''" :aria-label="t('common.themeDark')" :aria-pressed="theme.dark.value" @click="theme.set(true)">
      <PoadIcon name="moon" :size="14" />
    </button>
  </div>
</template>
