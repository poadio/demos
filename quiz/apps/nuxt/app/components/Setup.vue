<script setup lang="ts">
import Decor from './Decor.vue';
import Marque from './Marque.vue';
</script>

<template>
  <main class="scene" data-theme="soleil">
    <Decor />
    <header class="haut"><Marque /></header>
    <div class="centre">
      <div class="carte" style="max-width: 640px; text-align: left">
        <h1 class="titre">Brancher l’application sur poad</h1>
        <p><code>POAD_URL</code> et <code>POAD_ANON_KEY</code> manquent : l’application ne connaît pas son projet poad.</p>
        <p>En local : <code>poad init</code> puis <code>poad start</code> à la racine du projet.</p>
        <p>Sinon : renseignez ces deux variables dans <code>.env.local</code> (voir <code>.env.example</code>).</p>
      </div>
    </div>
  </main>
</template>
