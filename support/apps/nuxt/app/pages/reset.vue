<script setup lang="ts">
import { ref } from 'vue';
import { PoadButton, PoadCard, PoadField, PoadPassword } from '@poadio/ui-vue';
import SignedIn from '~/components/SignedIn.vue';
import { HOME_SIGNED_IN, useAuth } from '~/core/auth';
import { useT } from '~/i18n/use-i18n';

/** Nouveau mot de passe, après le lien de réinitialisation */
definePageMeta({ title: 'title.reset' });
const auth = useAuth();
const t = useT();
const password = ref('');
const confirm = ref('');
const busy = ref(false);
const after = () => navigateTo(auth.needsMfa ? '/mfa' : HOME_SIGNED_IN, { replace: true });

async function save() {
  const poad = auth.poad;
  if (!poad) return;
  busy.value = true;
  const user = await auth.run(() => poad.auth.updateUser({ password: password.value }), t('reset.changed'));
  busy.value = false;
  if (user) await after();
}
</script>

<template>
  <div class="screen">
    <SignedIn :mfa="false">
      <section class="auth">
        <div class="auth-head">
          <h1>{{ t('title.reset') }}</h1>
          <p class="lead">{{ t('reset.lead', { email: auth.user?.email ?? '' }) }}</p>
        </div>
        <PoadCard>
          <form class="form" @submit.prevent="save">
            <PoadField plain :label="t('reset.new')" required>
              <PoadPassword v-model="password" name="password" toggle-mask feedback autocomplete="new-password" />
            </PoadField>
            <PoadField plain :label="t('reset.confirm')" required :error="confirm && confirm !== password ? t('reset.differ') : ''">
              <PoadPassword v-model="confirm" name="confirm" :toggle-mask="false" autocomplete="new-password" />
            </PoadField>
            <div class="row">
              <PoadButton type="submit" :loading="busy" :disabled="!password || password !== confirm">{{ t('common.save') }}</PoadButton>
              <PoadButton type="button" variant="text" @click="after">{{ t('common.later') }}</PoadButton>
            </div>
          </form>
        </PoadCard>
      </section>
    </SignedIn>
  </div>
</template>
