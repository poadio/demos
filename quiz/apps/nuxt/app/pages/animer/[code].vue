<script setup lang="ts">
import Animer from '~/components/Animer.vue';
import Pret from '~/components/Pret.vue';

/** /animer/482913?quiz=sciences : le grand écran */
const route = useRoute();
const code = String(route.params['code']);
useHead({ title: `Partie ${code}` });
</script>

<template>
  <Pret><Animer :code="code" :quiz="String(route.query['quiz'] ?? '')" /></Pret>
</template>
