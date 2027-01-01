<script setup lang="ts">
/** Une URL inconnue ramène à l'accueil (comme les starters Angular et Next.js) */
definePageMeta({ middleware: () => navigateTo('/', { replace: true }) });
</script>

<template>
  <div />
</template>
