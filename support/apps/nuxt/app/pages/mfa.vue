<script setup lang="ts">
import { computed, ref } from 'vue';
import { PoadButton, PoadCard, PoadField, PoadInput, PoadSelect } from '@poadio/ui-vue';
import SignedIn from '~/components/SignedIn.vue';
import { useAuth } from '~/core/auth';
import { useT } from '~/i18n/use-i18n';

/** Second facteur demandé après la connexion (aal1 → aal2) */
definePageMeta({ title: 'title.mfa' });
const auth = useAuth();
const t = useT();
const factors = computed(() =>
  (auth.user?.factors ?? []).filter((f) => f.status === 'verified').map((f) => ({ id: f.id, label: f.friendly_name || `TOTP ${f.id.slice(0, 8)}` })),
);
const factorId = ref<string | null>(null);
const code = ref('');
const busy = ref(false);

async function verify() {
  const id = factorId.value || factors.value[0]?.id;
  const poad = auth.poad;
  if (!id || !poad) return;
  busy.value = true;
  await auth.run(() => poad.auth.mfa.challengeAndVerify({ factorId: id, code: code.value }));
  busy.value = false;
  code.value = '';
}
</script>

<template>
  <div class="screen">
    <SignedIn :mfa="false">
      <section class="auth">
        <div class="auth-head">
          <h1>{{ t('title.mfa') }}</h1>
          <p class="lead">{{ t('mfa.lead') }}</p>
        </div>
        <PoadCard>
          <form class="form" @submit.prevent="verify">
            <PoadField v-if="factors.length > 1" plain :label="t('mfa.factor')">
              <PoadSelect :model-value="factorId ?? factors[0]?.id" :options="factors" option-label="label" option-value="id" @update:model-value="factorId = $event as string | null" />
            </PoadField>
            <PoadField :label="t('common.code')" required>
              <PoadInput v-model="code" mono name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required autofocus />
            </PoadField>
            <div class="row">
              <PoadButton type="submit" :loading="busy" :disabled="code.length !== 6">{{ t('mfa.verify') }}</PoadButton>
              <PoadButton type="button" variant="text" @click="auth.signOut()">{{ t('common.signOut') }}</PoadButton>
            </div>
          </form>
        </PoadCard>
      </section>
    </SignedIn>
  </div>
</template>
