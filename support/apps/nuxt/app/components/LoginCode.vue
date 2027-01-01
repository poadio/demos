<script setup lang="ts">
import { PoadButton, PoadField, PoadInput, PoadMessage } from '@poadio/ui-vue';
import type { MessageKey } from '~/i18n';
import { useT } from '~/i18n/use-i18n';

/** Code reçu par e-mail (inscription, lien magique, oubli), à la place du formulaire de l'onglet */
defineProps<{ email: string; label: MessageKey; mail?: string | null; busy: boolean; canResend?: boolean }>();
const emit = defineEmits<{ verify: []; resend: []; change: [] }>();
const code = defineModel<string>({ required: true });
const t = useT();
</script>

<template>
  <form class="form" @submit.prevent="emit('verify')">
    <PoadMessage severity="info" variant="soft" size="sm">
      {{ t('login.sentTo', { email }) }}
      <a v-if="mail" :href="mail" target="_blank" rel="noopener">{{ t('login.openMailbox') }}</a>
    </PoadMessage>
    <PoadField :label="t(label)" required>
      <PoadInput v-model="code" mono name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required />
    </PoadField>
    <div class="row">
      <PoadButton type="submit" :loading="busy" :disabled="code.length !== 6">{{ t('login.validate') }}</PoadButton>
      <PoadButton v-if="canResend" type="button" variant="text" @click="emit('resend')">{{ t('login.resend') }}</PoadButton>
      <PoadButton type="button" variant="text" @click="emit('change')">{{ t('login.changeEmail') }}</PoadButton>
    </div>
  </form>
</template>
