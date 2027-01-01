<script setup lang="ts">
import { UI_FR, provideUiI18n } from '@poadio/ui-vue';

// Langue des composants ; les écrans, eux, sont écrits en français
provideUiI18n({ locale: 'fr-FR', messages: UI_FR });
</script>

<template>
  <NuxtPage />
</template>
