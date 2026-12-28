<script setup lang="ts">
import { PoadSpinner } from '@poadio/ui-vue';
</script>

<template>
  <div class="pending" role="status" aria-busy="true">
    <PoadSpinner :size="22" />
  </div>
</template>
