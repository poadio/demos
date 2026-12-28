<script setup lang="ts">
import StationMap from '~/components/trains/StationMap.vue';
import Ready from '~/components/Ready.vue';

/** Les gares sur la carte, colorées selon le retard */
definePageMeta({ title: 'title.map' });
</script>

<template>
  <Ready><StationMap /></Ready>
</template>
