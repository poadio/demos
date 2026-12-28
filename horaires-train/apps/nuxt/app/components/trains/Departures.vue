<script setup lang="ts">
import { onUnmounted, ref, watch } from 'vue';
import { PoadCombo, PoadField, PoadSegmented, PoadTable } from '@poadio/ui-vue';
import Source from '~/components/Source.vue';
import { choisirGare, COLONNES, retirerLesPartis, stores } from '~/core/stores';

const SENS = [
  { value: 'departs', label: 'Départs' },
  { value: 'arrivees', label: 'Arrivées' },
];
const sens = ref<unknown>('departs');
const route = useRoute();
watch(() => route.query['gare'], (gare) => choisirGare(gare as string | undefined), { immediate: true });
onUnmounted(retirerLesPartis());
</script>

<template>
  <section class="page page-wide">
    <div class="barre">
      <PoadField plain class="gare" :store="stores.choix" field="gare">
        <PoadCombo dropdown aria-label="Gare" placeholder="Chercher une gare…" />
      </PoadField>
      <PoadSegmented v-model="sens" :options="SENS" aria-label="Sens" />
    </div>
    <PoadTable
      :key="String(sens)"
      class="cliquable"
      :store="sens === 'departs' ? stores.departs : stores.arrivees"
      :fields="sens === 'departs' ? COLONNES.departs : COLONNES.arrivees"
      hoverable
      empty-message="Aucun train annoncé dans cette gare pour le moment."
      @row-click="({ row }) => navigateTo(`/app/trains/${(row as Record<string, unknown>)['numero']}`)"
    />
    <Source />
  </section>
</template>
