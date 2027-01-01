<script setup lang="ts">
import Forme from './Forme.vue';
</script>

<template>
  <div class="decor" aria-hidden="true"><Forme v-for="n in 4" :key="n" :n="n - 1" /></div>
</template>
