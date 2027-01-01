<script setup lang="ts">
import Jouer from '~/components/Jouer.vue';
import Pret from '~/components/Pret.vue';

/** /jouer/482913 : le téléphone d'un joueur */
const code = String(useRoute().params['code']);
useHead({ title: `Jouer, partie ${code}` });
</script>

<template>
  <Pret><Jouer :code="code" /></Pret>
</template>
