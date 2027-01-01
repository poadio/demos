<script setup lang="ts">
import { useSignedIn } from '~/core/guards';
import Pending from './Pending.vue';

/** Contenu réservé aux utilisateurs connectés (voir app/core/guards.ts) */
const props = withDefaults(defineProps<{ mfa?: boolean; roles?: string[] }>(), { mfa: true, roles: undefined });
const ok = useSignedIn(props);
</script>

<template>
  <slot v-if="ok" />
  <Pending v-else />
</template>
