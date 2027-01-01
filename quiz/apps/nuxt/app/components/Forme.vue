<script setup lang="ts">
defineProps<{ n: number }>();
</script>

<template>
  <i :class="`forme f${n}`" aria-hidden="true" />
</template>
