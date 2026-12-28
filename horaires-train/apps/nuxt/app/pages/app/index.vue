<script setup lang="ts">
import Departures from '~/components/trains/Departures.vue';
import Ready from '~/components/Ready.vue';

/** Les départs et les arrivées d'une gare : /app?gare=87686006 */
definePageMeta({ title: 'title.departures' });
</script>

<template>
  <Ready><Departures /></Ready>
</template>
