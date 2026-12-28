<script setup lang="ts">
import { computed, watch } from 'vue';
import { useReadable } from '@poadio/data/vue';
import { PoadButton, PoadIcon, PoadTable } from '@poadio/ui-vue';
import LinkButton from '~/components/LinkButton.vue';
import Source from '~/components/Source.vue';
import { useAuth } from '~/core/auth';
import { COLONNES, etat, nePlusSuivre, stores, suivre, voirTrain } from '~/core/stores';

const auth = useAuth();
const route = useRoute();
const numero = computed(() => String(route.params['numero'] ?? ''));
const resume = useReadable(stores.train);
const suivis = useReadable(stores.suivis);
const train = computed(() => resume.value.rows[0]);
const suivi = computed(() => suivis.value.rows.some((l) => l['numero'] === numero.value));
watch(numero, voirTrain, { immediate: true });
watch(() => !!auth.session, (connecte) => connecte && void stores.suivis.load(), { immediate: true });
</script>

<template>
  <section class="page page-wide">
    <div v-if="train">
      <h2 class="trajet">{{ train['provenance'] }} → {{ train['destination'] }}</h2>
      <p class="lead">{{ train['categorie'] }} {{ numero }} · {{ etat(train) }}</p>
    </div>
    <p v-else class="lead">{{ resume.status === 'ready' ? `Le train ${numero} n’est pas annoncé en ce moment.` : 'Recherche du train…' }}</p>
    <div class="barre">
      <LinkButton v-if="!auth.session" variant="outline" :to="`/login?next=${encodeURIComponent(`/app/trains/${numero}`)}`">
        <PoadIcon name="log-in" :size="16" /> Se connecter pour suivre ce train
      </LinkButton>
      <PoadButton v-else-if="suivi" variant="outline" @click="nePlusSuivre(numero)"><PoadIcon name="star-off" :size="16" /> Ne plus suivre</PoadButton>
      <PoadButton v-else @click="suivre(numero)"><PoadIcon name="star" :size="16" /> Suivre ce train</PoadButton>
    </div>
    <PoadTable :store="stores.arrets" :fields="COLONNES.arrets" />
    <Source />
  </section>
</template>
