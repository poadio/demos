<script setup lang="ts">
import { PoadMap, PoadMapLayer } from '@poadio/ui-vue';
import Source from '~/components/Source.vue';
import { COULEURS, LEGENDE, stores } from '~/core/stores';

const CENTRE: [number, number] = [2.4, 46.6];
const STYLE = { color: { field: 'etat', categories: COULEURS }, radius: 5 };
</script>

<template>
  <section class="page page-wide">
    <ul class="legende">
      <li>Plus grand retard en gare :</li>
      <li v-for="l in LEGENDE" :key="l.texte"><i :style="{ background: l.couleur }" />{{ l.texte }}</li>
    </ul>
    <div class="carte">
      <PoadMap basemap="osm" height="560px" aria-label="Gares et retards" :center="CENTRE" :zoom="5">
        <PoadMapLayer id="gares" label="Gares" tooltip="nom" :store="stores.carte" :map-style="STYLE" @feature-click="(e) => navigateTo(`/app?gare=${e.properties['code']}`)" />
      </PoadMap>
    </div>
    <Source />
  </section>
</template>
