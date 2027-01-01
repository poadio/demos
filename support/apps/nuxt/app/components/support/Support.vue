<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useReadable } from '@poadio/data/vue';
import { PoadButton, PoadField, PoadIcon, PoadSegmented, PoadTag } from '@poadio/ui-vue';
import Formulaire from './Formulaire.vue';
import { auteur, categorie, creerTicket, deMoi, ecrire, FILTRES, liste, origine, ouvrir, quand, resoudre, sources, statut, stores, urgent, valider, voirTicket } from '~/core/stores';

/** Les tickets à gauche, la conversation à droite : /app, /app/tickets/nouveau et /app/tickets/:id */
type Ton = 'info' | 'warning' | 'success' | 'neutral';
const route = useRoute();
const id = computed(() => String(route.params['id'] ?? ''));
const agents = useReadable(stores.agents);
const tickets = useReadable(stores.tickets);
const messages = useReadable(stores.messages);
const brouillons = useReadable(stores.brouillons);
const agent = computed(() => agents.value.rows.length > 0);
const filtre = ref('ouverts');
const vus = computed(() => liste(tickets.value.rows, filtre.value, agent.value));
const ticket = computed(() => tickets.value.rows.find((t) => t['id'] === id.value));
const brouillon = computed(() => (agent.value ? brouillons.value.rows[0] : undefined));
const ton = (t: Record<string, unknown>) => statut(t, agent.value).ton as Ton;

const sujet = ref('');
const texte = ref('');
const relu = ref('');
onMounted(ouvrir);
watch(id, (v) => {
  texte.value = '';
  voirTicket(v === 'nouveau' ? '' : v);
}, { immediate: true });
// Un nouveau brouillon remplit le champ ; la correction en cours n'est jamais écrasée
watch(() => brouillon.value?.['id'], () => (relu.value = String(brouillon.value?.['corps'] ?? '')), { immediate: true });

async function demander() {
  const r = await creerTicket(sujet.value, texte.value);
  if (!r.erreur) {
    sujet.value = '';
    await navigateTo(`/app/tickets/${r.id}`);
  }
  return r.erreur;
}
async function repondre() {
  const { erreur } = await ecrire(id.value, texte.value, agent.value);
  if (!erreur) texte.value = '';
  return erreur;
}
const envoyer = async () => (await valider(String(brouillon.value?.['id']), relu.value)).erreur;
</script>

<template>
  <section :class="['page page-wide support', { ouvert: id }]">
    <div class="colonne">
      <div class="tete">
        <PoadSegmented v-model="filtre" aria-label="Tickets montrés" :options="FILTRES" />
        <PoadButton v-if="!agent" @click="navigateTo('/app/tickets/nouveau')"><PoadIcon name="plus" :size="16" /> Nouvelle demande</PoadButton>
      </div>
      <ul v-if="vus.length" class="tickets">
        <li v-for="t in vus" :key="String(t['id'])">
          <NuxtLink class="ticket" :to="`/app/tickets/${t['id']}`" :aria-current="t['id'] === id ? 'page' : undefined">
            <strong>{{ t['sujet'] }}</strong>
            <span class="ligne">
              <PoadTag :value="statut(t, agent).texte" :severity="ton(t)" size="sm" />
              <PoadTag v-if="agent && urgent(t)" value="Urgent" severity="danger" size="sm" />
              {{ agent ? categorie(t) : '' }}<time>{{ quand(t['maj_le']) }}</time>
            </span>
          </NuxtLink>
        </li>
      </ul>
      <p v-else class="lead">{{ tickets.status !== 'ready' ? 'Chargement…' : agent ? 'Rien à traiter.' : 'Aucune demande pour le moment.' }}</p>
    </div>

    <div v-if="id === 'nouveau'" class="fil">
      <h2>Nouvelle demande</h2>
      <Formulaire libelle="Envoyer" :agir="demander">
        <PoadField label="Sujet"><input v-model="sujet" class="poad-input" required minlength="3" maxlength="120" placeholder="Ma batterie ne charge plus" /></PoadField>
        <PoadField label="Message"><textarea v-model="texte" class="poad-input" required rows="4" maxlength="4000" placeholder="Dites-nous ce qui se passe, et depuis quand." /></PoadField>
      </Formulaire>
    </div>
    <div v-else-if="id && ticket" class="fil">
      <NuxtLink class="retour" to="/app">← Tous les tickets</NuxtLink>
      <header>
        <h2>{{ ticket['sujet'] }}</h2>
        <div class="infos">
          N° {{ ticket['numero'] }}
          <PoadTag :value="statut(ticket, agent).texte" :severity="ton(ticket)" size="sm" />
          <PoadTag v-if="agent && urgent(ticket)" value="Urgent" severity="danger" size="sm" />
          <PoadTag v-if="agent && categorie(ticket)" :value="categorie(ticket)" severity="neutral" size="sm" />
        </div>
      </header>
      <ul class="bulles">
        <li v-for="m in messages.rows" :key="String(m['id'])" :class="['bulle', { moi: deMoi(m, agent) }]"><small>{{ auteur(m, agent) }}</small><p>{{ m['corps'] }}</p></li>
      </ul>
      <section v-if="brouillon" class="brouillon" aria-label="Réponse proposée">
        <header><h3>Réponse à relire</h3><PoadTag :value="origine(brouillon)" :severity="brouillon['origine'] === 'ia' ? 'info' : 'neutral'" size="sm" /></header>
        <p v-if="sources(brouillon).length" class="sources">D’après : {{ sources(brouillon).join(', ') }}</p>
        <Formulaire libelle="Valider et envoyer" icone="check" :agir="envoyer">
          <textarea v-model="relu" class="poad-input" required rows="7" maxlength="4000" aria-label="Réponse à relire" />
          <template #autres><PoadButton type="button" variant="outline" @click="resoudre(id)">Marquer résolu</PoadButton></template>
        </Formulaire>
      </section>
      <template v-else>
        <p v-if="agent && ticket['statut'] === 'nouveau'" class="attente" role="status">Une réponse se prépare…</p>
        <Formulaire libelle="Envoyer" :agir="repondre">
          <textarea v-model="texte" class="poad-input" required rows="4" maxlength="4000" aria-label="Votre message" :placeholder="agent ? 'Écrire au client…' : 'Ajouter un message…'" />
          <template #autres><PoadButton v-if="agent && ticket['statut'] !== 'resolu'" type="button" variant="outline" @click="resoudre(id)">Marquer résolu</PoadButton></template>
        </Formulaire>
      </template>
    </div>
    <div v-else :class="['fil', { vide: !id }]"><p class="lead">{{ !id ? 'Choisissez un ticket pour lire la conversation.' : tickets.status === 'ready' ? 'Ce ticket n’existe pas, ou n’est pas à vous.' : 'Chargement…' }}</p></div>
  </section>
</template>
