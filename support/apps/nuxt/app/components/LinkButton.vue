<script setup lang="ts">
import { computed } from 'vue';
import { buttonClasses, type ButtonOptions } from '@poadio/ui-core';

/** Lien à l'allure de PoadButton (mêmes classes : buttonClasses de @poadio/ui-core) */
const props = defineProps<{ to: string; severity?: string; variant?: string; size?: string; block?: boolean }>();
const classes = computed(() => buttonClasses({ severity: props.severity, variant: props.variant, size: props.size, block: props.block } as ButtonOptions));
</script>

<template>
  <NuxtLink :to="to" :class="classes"><slot /></NuxtLink>
</template>
