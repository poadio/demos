<script setup lang="ts">
import { PoadCard, PoadMessage } from '@poadio/ui-vue';
import Brand from '~/components/Brand.vue';
import Rich from '~/components/Rich';
import { useT } from '~/i18n/use-i18n';

/** Affichée tant que POAD_URL et POAD_ANON_KEY manquent : comment brancher l'application sur poad */
definePageMeta({ title: 'title.setup' });
const t = useT();
const SAMPLE = 'docker run -p 8080:3000 \\\n  -e POAD_URL=https://mon-projet.example.com \\\n  -e POAD_ANON_KEY=eyJ… mon-app';
</script>

<template>
  <div class="screen screen-top">
    <section class="page setup" style="width: 100%; max-width: 620px">
      <NuxtLink to="/" class="home-link"><Brand :size="32" /></NuxtLink>
      <h1>{{ t('setup.title') }}</h1>
      <PoadMessage severity="warning" variant="soft"><Rich :text="t('setup.missing')" /></PoadMessage>
      <PoadCard>
        <ol>
          <li><Rich :text="t('setup.local')" /></li>
          <li><Rich :text="t('setup.dotenv')" /></li>
        </ol>
        <p class="muted">{{ t('setup.docker') }}</p>
        <pre class="json">{{ SAMPLE }}</pre>
      </PoadCard>
    </section>
  </div>
</template>
