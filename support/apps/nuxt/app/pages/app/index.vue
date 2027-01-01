<script setup lang="ts">
import SignedIn from '~/components/SignedIn.vue';
import Support from '~/components/support/Support.vue';

/** Les tickets, et la conversation choisie */
definePageMeta({ title: 'title.tickets' });
</script>

<template>
  <SignedIn><Support /></SignedIn>
</template>
