<script setup lang="ts">
import { ref } from 'vue';
import { useReadable } from '@poadio/data/vue';
import { PoadButton, PoadOtp } from '@poadio/ui-vue';
import { nouveauCode, pluriel, points, stores } from '~/core/stores';
import Decor from './Decor.vue';
import Forme from './Forme.vue';
import Marque from './Marque.vue';

/** Accueil : rejoindre une partie avec son code, en animer une, et les derniers podiums en direct */
const code = ref('');
const quiz = useReadable(stores.quiz);
const parties = useReadable(stores.parties);
const rejoindre = (c: string) => c.length === 6 && navigateTo(`/jouer/${c}`);
const animer = (id: string) => navigateTo(`/animer/${nouveauCode()}?quiz=${id}`);
</script>

<template>
  <main>
    <section class="scene accueil" data-theme="soleil">
      <Decor />
      <header class="haut"><Marque /></header>
      <div class="ouverture">
        <div>
          <h1 class="geant">Toute la salle joue.</h1>
          <p class="texte">Une question sur le grand écran, quatre formes sur chaque téléphone. Les réponses et le classement arrivent en direct.</p>
        </div>
        <div class="carte">
          <h2 class="titre">Rejoindre une partie</h2>
          <p class="discret">Tapez le code affiché sur le grand écran.</p>
          <PoadOtp v-model="code" :length="6" aria-label="Code de la partie" @complete="rejoindre" />
          <div class="action"><PoadButton type="button" @click="rejoindre(code)">Rejoindre</PoadButton></div>
        </div>
      </div>
    </section>
    <section class="suite">
      <h2 class="titre">Animer un quiz</h2>
      <div class="grille">
        <article v-for="(q, i) in quiz.rows" :key="q.id" class="quiz" :data-theme="q.theme">
          <Forme :n="i % 4" />
          <span class="emoji" aria-hidden="true">{{ q.emoji }}</span>
          <h3 class="titre">{{ q.titre }}</h3>
          <p>{{ q.accroche }}<br />{{ pluriel(q.questions, 'question') }}</p>
          <div class="action"><PoadButton type="button" :aria-label="`Animer ${q.titre}`" @click="animer(q.id)">Animer</PoadButton></div>
        </article>
      </div>
      <div v-if="parties.rows.length" class="suite-podiums">
        <h2 class="titre">Derniers podiums</h2>
        <ul class="podiums">
          <li v-for="p in parties.rows" :key="p.id">
            <b>{{ quiz.rows.find((q) => q.id === p.quiz_id)?.titre }}</b>
            <span v-for="(j, i) in p.podium" :key="i">{{ i + 1 }}. {{ j.avatar }} {{ j.pseudo }}, {{ points(j.points) }}</span>
          </li>
        </ul>
      </div>
    </section>
  </main>
</template>
