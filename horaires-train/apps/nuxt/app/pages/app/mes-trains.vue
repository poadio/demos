<script setup lang="ts">
import MyTrains from '~/components/trains/MyTrains.vue';
import SignedIn from '~/components/SignedIn.vue';

/** Les trains suivis : la base ne rend que ceux de l'utilisateur connecté */
definePageMeta({ title: 'title.myTrains' });
</script>

<template>
  <SignedIn><MyTrains /></SignedIn>
</template>
