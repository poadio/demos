<script setup lang="ts">
import { PoadTable } from '@poadio/ui-vue';
import Source from '~/components/Source.vue';
import { COLONNES, stores } from '~/core/stores';
</script>

<template>
  <section class="page page-wide">
    <p class="lead">Vos trains, avec leur retard en direct. Pour en ajouter un, ouvrez-le depuis une gare et cliquez sur « Suivre ce train ».</p>
    <PoadTable
      class="cliquable"
      :store="stores.mesTrains"
      :fields="COLONNES.mesTrains"
      hoverable
      empty-message="Vous ne suivez aucun train."
      @row-click="({ row }) => navigateTo(`/app/trains/${(row as Record<string, unknown>)['numero']}`)"
    />
    <Source />
  </section>
</template>
