<script setup lang="ts">
import { useSignedOut } from '~/core/guards';
import Pending from './Pending.vue';

/** Pages de connexion : inutiles une fois connecté (voir app/core/guards.ts) */
const ok = useSignedOut();
</script>

<template>
  <slot v-if="ok" />
  <Pending v-else />
</template>
