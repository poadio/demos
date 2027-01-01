<script setup lang="ts">
import { computed, onUnmounted, reactive, ref } from 'vue';
import { useReadable } from '@poadio/data/vue';
import { PoadButton } from '@poadio/ui-vue';
import { alerte, annonce, AVATARS, consigne, etiquette, FORMES, jouer, joueurGarde, lirePartie, repondre, stores, tuile } from '~/core/stores';
import Decor from './Decor.vue';
import Forme from './Forme.vue';

/** Le téléphone d'un joueur : son pseudo, puis quatre formes à toucher */
const props = defineProps<{ code: string }>();
const garde = joueurGarde(props.code);
const profil = reactive(garde ?? { pseudo: '', avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)]! });
const entre = ref(false);
let quitter: (() => void) | null = null;
function entrer() {
  quitter?.();
  entre.value = true;
  quitter = jouer(props.code, profil.pseudo.trim(), profil.avatar);
}
// Rechargée en pleine partie, la page reprend son joueur
if (garde) entrer();
onUnmounted(() => quitter?.());

const partie = useReadable(stores.partie);
const etat = useReadable(stores.moi);
const chrono = useReadable(stores.chrono);
const p = computed(() => lirePartie(partie.value.value));
const moi = computed(() => etat.value.value!);
const dedans = computed(() => entre.value && moi.value.id !== '');
const a = computed(() => annonce(p.value, moi.value.id, profil.pseudo));
const souci = computed(() => alerte(p.value, moi.value));
</script>

<template>
  <main :class="['scene', 'telephone', dedans && a.ton]" :data-theme="p.quiz?.theme">
    <Decor />
    <p v-if="souci" class="alerte" role="status">{{ souci }}</p>

    <div v-if="!dedans" key="inscription" class="centre">
      <form class="carte inscription" @submit.prevent="entrer">
        <div><h1 class="titre">Qui joue ?</h1><p class="discret">Partie {{ code }}</p></div>
        <p v-if="moi.refus" role="alert">{{ moi.refus }}</p>
        <label>Pseudo<input v-model="profil.pseudo" class="poad-input" maxlength="14" autocomplete="nickname" required /></label>
        <div class="avatars" role="group" aria-label="Avatar">
          <PoadButton v-for="v in AVATARS" :key="v" type="button" :pressed="v === profil.avatar" :aria-label="`Avatar ${v}`" @click="profil.avatar = v">{{ v }}</PoadButton>
        </div>
        <div class="action"><PoadButton type="submit">Entrer</PoadButton></div>
      </form>
    </div>

    <template v-else-if="p.phase === 'question'">
      <header class="haut"><span class="pastille">{{ etiquette(p) }}</span><span class="pastille" role="timer">{{ chrono.value?.secondes }} s</span></header>
      <h1 class="titre consigne">{{ p.question?.texte }}</h1>
      <div class="tuiles jouables">
        <div v-for="(t, i) in p.question?.choix" :key="i" :class="tuile(i, moi.choix)">
          <PoadButton :disabled="moi.choix >= 0" :aria-label="`${t}, ${FORMES[i]}`" @click="repondre(i)"><Forme :n="i" />{{ t }}</PoadButton>
        </div>
      </div>
      <p class="consigne-jeu" role="status">{{ consigne(moi.choix) }}</p>
    </template>

    <div v-else :key="`${p.phase}|${p.numero}`" class="centre" role="status">
      <span v-if="a.rond" class="portrait" aria-hidden="true">{{ profil.avatar }}</span>
      <p v-if="a.haut" class="pastille">{{ a.haut }}</p>
      <h1 class="enonce petit">{{ a.titre }}</h1>
      <p v-if="a.detail" class="texte">{{ a.detail }}</p>
      <p v-if="a.rang" class="pastille">{{ a.rang }}</p>
      <div v-if="a.jauge" class="jauge" aria-hidden="true"><i /></div>
    </div>
  </main>
</template>
