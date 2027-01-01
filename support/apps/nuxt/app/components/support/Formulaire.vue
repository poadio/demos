<script setup lang="ts">
import { ref } from 'vue';
import { PoadButton, PoadIcon, PoadMessage } from '@poadio/ui-vue';

/** Un formulaire : l'action rend une erreur en clair, ou '' */
const props = withDefaults(defineProps<{ libelle: string; icone?: string; agir: () => Promise<string> }>(), { icone: 'mail' });
const erreur = ref('');
const envoi = ref(false);
async function soumettre() {
  envoi.value = true;
  erreur.value = await props.agir();
  envoi.value = false;
}
</script>

<template>
  <form @submit.prevent="soumettre">
    <slot />
    <div role="alert"><PoadMessage v-if="erreur" severity="danger" variant="soft">{{ erreur }}</PoadMessage></div>
    <div class="actions">
      <PoadButton type="submit" :loading="envoi"><PoadIcon :name="icone" :size="16" /> {{ libelle }}</PoadButton>
      <slot name="autres" />
    </div>
  </form>
</template>
