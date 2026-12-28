<script setup lang="ts">
import { APP } from '~/app.meta';

/** Logo + nom de l'application (public/logo.svg, title de package.json) */
withDefaults(defineProps<{ size?: number; version?: boolean }>(), { size: 32, version: false });
</script>

<template>
  <span class="brand">
    <img class="brand-logo" src="/logo.svg" alt="" :width="size" :height="size" />
    <span class="brand-txt">
      <span class="brand-title">{{ APP.name }}</span>
      <span v-if="version" class="brand-ver">{{ APP.version }}</span>
    </span>
  </span>
</template>
