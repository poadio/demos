<script setup lang="ts">
import { configFrom, useEnvValues } from '~/core/env';
import { pret } from '~/core/poad';
import Setup from './Setup.vue';

/** Les écrans attendent les stores ; sans projet poad, la page dit comment le brancher */
const config = configFrom(useEnvValues().value);
</script>

<template>
  <Setup v-if="!config" />
  <slot v-else-if="pret" />
  <main v-else class="scene" aria-busy="true" />
</template>
