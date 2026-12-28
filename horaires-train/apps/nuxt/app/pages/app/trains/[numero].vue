<script setup lang="ts">
import Train from '~/components/trains/Train.vue';
import Ready from '~/components/Ready.vue';

/** Un train et ses arrêts : /app/trains/:numero */
definePageMeta({ title: 'title.train' });
</script>

<template>
  <Ready><Train /></Ready>
</template>
