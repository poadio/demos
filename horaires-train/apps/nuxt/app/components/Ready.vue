<script setup lang="ts">
import { useAuth } from '~/core/auth';
import Pending from './Pending.vue';

/** Page ouverte à tous, une fois le projet joint : les stores existent (app/core/stores.ts) */
const auth = useAuth();
</script>

<template>
  <slot v-if="auth.ready && auth.poad" />
  <Pending v-else />
</template>
