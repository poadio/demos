<script setup lang="ts">
import { onMounted } from 'vue';
import Pending from '~/components/Pending.vue';

/** L'application s'ouvre sur les départs */
onMounted(() => navigateTo('/app', { replace: true }));
</script>

<template>
  <Pending />
</template>
