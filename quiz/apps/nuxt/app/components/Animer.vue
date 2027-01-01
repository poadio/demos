<script setup lang="ts">
import { computed, onUnmounted } from 'vue';
import { useReadable } from '@poadio/data/vue';
import { PoadButton, PoadQrCode } from '@poadio/ui-vue';
import { adresse, animateurJoue, animer, avancement, avecRobots, barres, CONFETTIS, consigne, COUPURE, effectif, etiquette, inviterRobots, lancer, marches, points, repere, repondre, stores, suivant, tuile, vueAnimateur } from '~/core/stores';
import Decor from './Decor.vue';
import Forme from './Forme.vue';
import Marque from './Marque.vue';

/** Le grand écran : salle d'attente, questions, réponses, classement, podium */
const props = defineProps<{ code: string; quiz: string }>();
onUnmounted(animer(props.code, props.quiz));
const partie = useReadable(stores.partie);
const moi = useReadable(stores.moi);
const chrono = useReadable(stores.chrono);
const p = computed(() => vueAnimateur(partie.value.value, moi.value.value?.id ?? ''));
const c = computed(() => chrono.value.value!);
const choix = computed(() => moi.value.value?.choix ?? -1);
const ici = computed(() => animateurJoue(p.value));
const accueil = () => location.assign('/');
</script>

<template>
  <main :class="['scene', { nuit: p.phase === 'question' || p.phase === 'reponse' }]" :data-theme="p.quiz?.theme">
    <Decor />
    <header class="haut">
      <span v-if="p.quiz" class="marque"><span class="emoji" aria-hidden="true">{{ p.quiz.emoji }}</span>{{ p.quiz.titre }}</span>
      <Marque v-else />
      <span v-if="p.numero && p.phase !== 'podium'" class="pastille">{{ etiquette(p) }}</span>
      <span v-if="p.numero" class="pastille">Code {{ code }}</span>
    </header>
    <p v-if="moi.value?.coupe" class="alerte" role="status">{{ COUPURE }}</p>

    <div v-if="p.phase === 'attente'" key="attente" class="centre">
      <h1 class="enonce petit">{{ moi.value?.refus || 'Ouverture de la partie…' }}</h1>
      <div v-if="moi.value?.refus" class="action"><PoadButton @click="accueil">Retour à l’accueil</PoadButton></div>
    </div>

    <div v-else-if="p.phase === 'salle'" key="salle" class="salle">
      <div class="carte invitation">
        <PoadQrCode :value="adresse(code)" :aria-label="`Rejoindre la partie ${code}`" />
        <p>ou tapez le code</p>
        <p class="code">{{ code.slice(0, 3) }} {{ code.slice(3) }}</p>
        <p class="discret">{{ adresse(code).replace(/^https?:\/\//, '') }}</p>
      </div>
      <div class="attente">
        <h1 class="enonce">Sortez vos téléphones</h1>
        <p class="texte" role="status">{{ effectif(p) }}</p>
        <ul class="joueurs">
          <li v-for="j in p.joueurs" :key="j.id"><span class="rond" aria-hidden="true">{{ j.avatar }}</span>{{ j.pseudo }}</li>
        </ul>
        <div class="action">
          <PoadButton @click="lancer">Commencer</PoadButton>
          <PoadButton v-if="!avecRobots(p)" variant="outline" @click="inviterRobots">Ajouter des robots</PoadButton>
        </div>
      </div>
    </div>

    <div v-else-if="p.phase === 'lecture'" key="lecture" class="centre">
      <h1 class="enonce">{{ p.question?.texte }}</h1>
      <div class="jauge" aria-hidden="true"><i /></div>
    </div>

    <div v-else-if="p.phase === 'question'" key="question" class="centre">
      <h1 class="enonce petit">{{ p.question?.texte }}</h1>
      <div :class="['chrono', { presse: c.secondes <= 5 }]" role="timer" aria-label="Temps restant" :style="{ '--part': c.part }">{{ c.secondes }}</div>
      <p class="texte">{{ avancement(p) }}</p>
      <div class="tuiles">
        <div v-for="(t, i) in p.question?.choix" :key="i" :class="tuile(i, choix)">
          <PoadButton :disabled="choix >= 0" @click="repondre(i)"><Forme :n="i" />{{ t }}</PoadButton>
        </div>
      </div>
      <p class="consigne-jeu" role="status">{{ consigne(choix, ici) }}</p>
      <div class="action"><PoadButton variant="outline" @click="suivant">Voir la réponse</PoadButton></div>
    </div>

    <div v-else-if="p.phase === 'reponse'" key="reponse" class="centre">
      <h1 class="enonce petit">{{ p.question?.texte }}</h1>
      <div class="tuiles">
        <div v-for="(t, i) in p.question?.choix" :key="i" :class="['tuile', `t${i}`, i === p.bonne ? 'bonne' : 'fausse']">
          <i class="barre" :style="{ width: `${barres(p)[i]}%` }" /><Forme :n="i" /><span>{{ t }}{{ repere(i, p, choix) }}</span><b>{{ p.repartition?.[i] }}</b>
        </div>
      </div>
      <div class="pied">
        <p class="texte">{{ p.anecdote }}</p>
        <div class="action"><PoadButton @click="suivant">{{ p.numero < p.total ? 'Classement' : 'Podium' }}</PoadButton></div>
      </div>
    </div>

    <div v-else-if="p.phase === 'classement'" key="classement" class="centre">
      <h1 class="enonce petit">Classement</h1>
      <ol class="classement">
        <li v-for="(j, i) in p.joueurs.slice(0, 5)" :key="j.id">
          <span>{{ i + 1 }}</span><span class="rond" aria-hidden="true">{{ j.avatar }}</span><span class="nom">{{ j.pseudo }}</span><span class="gain">{{ j.gain ? `+ ${j.gain}` : '' }}</span><span class="total">{{ points(j.points) }}</span>
        </li>
      </ol>
      <div class="action"><PoadButton @click="suivant">Question suivante</PoadButton></div>
    </div>

    <div v-else key="podium" class="centre">
      <div class="confettis" aria-hidden="true"><i v-for="({ forme, ...style }, i) in CONFETTIS" :key="i" :class="`forme f${forme}`" :style="style" /></div>
      <h1 class="enonce petit">Bravo {{ p.joueurs[0]?.pseudo }} !</h1>
      <ol class="marches">
        <li v-for="j in marches(p)" :key="j.id" :class="`rang${j.rang}`">
          <span class="avatar" aria-hidden="true">{{ j.avatar }}</span><span class="nom">{{ j.pseudo }}</span>
          <div class="bloc">{{ j.rang }}<small>{{ points(j.points) }}</small></div>
        </li>
      </ol>
      <div class="action"><PoadButton @click="accueil">Nouvelle partie</PoadButton></div>
    </div>
  </main>
</template>
