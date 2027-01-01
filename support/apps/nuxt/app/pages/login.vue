<script setup lang="ts">
import { computed, ref } from 'vue';
import { PoadButton, PoadCard, PoadDivider, PoadField, PoadIcon, PoadInput, PoadMessage, PoadPassword, PoadTab, PoadTabs } from '@poadio/ui-vue';
import type { Result } from '@poadio/client-js';
import Brand from '~/components/Brand.vue';
import Captcha from '~/components/Captcha.vue';
import LoginCode from '~/components/LoginCode.vue';
import Rich from '~/components/Rich';
import SignedOut from '~/components/SignedOut.vue';
import { useAuth } from '~/core/auth';
import { providerLabel, providerLogo } from '~/core/providers';
import { useT } from '~/i18n/use-i18n';

/** Connexion : mot de passe, inscription, lien magique, oubli, fournisseurs OAuth, sans compte */
definePageMeta({ title: 'title.login' });

type Sent = { email: string; type: 'signup' | 'email' | 'recovery' };

const auth = useAuth();
const t = useT();
const tab = ref<unknown>('password');
const busy = ref(false);
/** Fournisseur (ou « anonymous ») en cours, pour l'indicateur du bon bouton */
const pending = ref<string | null>(null);
const email = ref('');
const password = ref('');
const name = ref('');
const code = ref('');
/** Adresse à laquelle un code vient d'être envoyé, et pour quoi */
const sent = ref<Sent | null>(null);

/** CAPTCHA exigé par le service (/settings) */
const captcha = computed(() => {
  const c = auth.settings?.captcha;
  return c && c.site_key ? { provider: c.provider, siteKey: c.site_key } : null;
});
const captchaToken = ref<string | null>(null);
const widget = ref<InstanceType<typeof Captcha> | null>(null);
/** Envoi impossible tant que le CAPTCHA exigé n'est pas résolu */
const blocked = computed(() => Boolean(captcha.value) && !captchaToken.value);
const token = () => captchaToken.value ?? undefined;
const poad = () => auth.poad!;

async function call<T>(fn: () => Promise<Result<T>>, success?: string): Promise<T | null> {
  busy.value = true;
  try {
    return await auth.run(fn, success);
  } finally {
    busy.value = false;
    // Un jeton CAPTCHA ne sert qu'une fois
    widget.value?.reset();
  }
}

const signIn = () => call(() => poad().auth.signInWithPassword({ email: email.value, password: password.value, captchaToken: token() }));

async function signUp() {
  const data = await call(() =>
    poad().auth.signUp({
      email: email.value,
      password: password.value,
      data: name.value ? { name: name.value } : {},
      redirectTo: auth.redirect('/app'),
      captchaToken: token(),
    }),
  );
  if (data && !data.session) sent.value = { email: email.value, type: 'signup' };
}

async function sendLink() {
  const data = await call(() => poad().auth.signInWithOtp({ email: email.value, redirectTo: auth.redirect('/app'), captchaToken: token() }), t('login.emailSent'));
  if (data) sent.value = { email: email.value, type: 'email' };
}

async function sendRecovery() {
  const data = await call(
    () => poad().auth.resetPasswordForEmail(email.value, { redirectTo: auth.redirect('/reset'), captchaToken: token() }),
    t('login.recoverySent'),
  );
  if (data) sent.value = { email: email.value, type: 'recovery' };
}

async function verify() {
  const s = sent.value;
  if (!s) return;
  const ok = await call(() => poad().auth.verifyOtp({ email: s.email, token: code.value, type: s.type }));
  if (ok) {
    sent.value = null;
    code.value = '';
  }
}

async function resend() {
  const s = sent.value;
  if (s?.type !== 'signup') return;
  await call(() => poad().auth.resend({ type: 'signup', email: s.email, redirectTo: auth.redirect('/app'), captchaToken: token() }), t('login.resent'));
}

async function oauth(provider: string) {
  // La page part chez le fournisseur : l'indicateur reste jusqu'au départ
  pending.value = provider;
  await call(() => poad().auth.signInWithOAuth({ provider, redirectTo: auth.redirect('/app') }));
}

async function anonymous() {
  pending.value = 'anonymous';
  await call(() => poad().auth.signInAnonymously({ captchaToken: token() }));
  pending.value = null;
}

function changeTab(value: unknown) {
  tab.value = String(value);
  sent.value = null;
  code.value = '';
}

</script>

<template>
  <div class="screen">
    <SignedOut>
      <section class="auth">
        <div class="auth-head">
          <NuxtLink to="/"><Brand :size="32" /></NuxtLink>
          <h1>{{ t('login.title') }}</h1>
<p class="essai">En local, entrez avec <b>lea@support.test</b> (cliente) ou <b>sam@support.test</b> (équipe), mot de passe <b>support-demo</b>.</p>
        </div>

        <PoadCard>
          <PoadTabs :model-value="tab" variant="line" stretch scrollable @update:model-value="changeTab">
            <PoadTab value="password" :label="t('login.tabPassword')">
              <form class="form" @submit.prevent="signIn">
                <PoadField :label="t('common.email')" required>
                  <PoadInput v-model="email" type="email" name="email" autocomplete="username" required />
                </PoadField>
                <PoadField plain :label="t('common.password')" required>
                  <PoadPassword v-model="password" name="password" toggle-mask autocomplete="current-password" />
                </PoadField>
                <div class="row">
                  <PoadButton type="submit" :loading="busy" :disabled="!email || !password || blocked">
                    <PoadIcon name="log-in" :size="16" /> {{ t('common.signIn') }}
                  </PoadButton>
                  <PoadButton type="button" variant="text" @click="changeTab('recovery')">{{ t('login.forgot') }}</PoadButton>
                </div>
              </form>
            </PoadTab>

            <PoadTab value="signup" :label="t('login.tabSignup')">
              <LoginCode
                v-if="sent?.type === 'signup'"
                v-model="code"
                :email="sent.email"
                label="login.codeSignup"
                :mail="auth.config?.mail"
                :busy="busy" can-resend
                @resend="resend"
                @verify="verify"
                @change="sent = null"
              />
              <form v-else class="form" @submit.prevent="signUp">
                <PoadField :label="t('common.name')" optional :optional-text="t('common.optional')">
                  <PoadInput v-model="name" name="name" autocomplete="name" />
                </PoadField>
                <PoadField :label="t('common.email')" required>
                  <PoadInput v-model="email" type="email" name="email" autocomplete="email" required />
                </PoadField>
                <PoadField plain :label="t('common.password')" required :hint="t('login.minLength')">
                  <PoadPassword v-model="password" name="password" toggle-mask feedback autocomplete="new-password" />
                </PoadField>
                <PoadButton type="submit" :loading="busy" :disabled="!email || !password || blocked">
                  <PoadIcon name="user-plus" :size="16" /> {{ t('login.create') }}
                </PoadButton>
              </form>
            </PoadTab>

            <PoadTab value="otp" :label="t('login.tabOtp')">
              <LoginCode
                v-if="sent?.type === 'email'"
                v-model="code"
                :email="sent.email"
                label="login.codeOtp"
                :mail="auth.config?.mail"
                :busy="busy"
                @verify="verify"
                @change="sent = null"
              />
              <form v-else class="form" @submit.prevent="sendLink">
                <p class="muted" style="margin: 0">{{ t('login.otpHelp') }}</p>
                <PoadField :label="t('common.email')" required>
                  <PoadInput v-model="email" type="email" name="email" autocomplete="email" required />
                </PoadField>
                <PoadButton type="submit" :loading="busy" :disabled="!email || blocked">
                  <PoadIcon name="mail" :size="16" /> {{ t('login.send') }}
                </PoadButton>
              </form>
            </PoadTab>

            <PoadTab value="recovery" :label="t('login.tabRecovery')">
              <LoginCode
                v-if="sent?.type === 'recovery'"
                v-model="code"
                :email="sent.email"
                label="login.codeRecovery"
                :mail="auth.config?.mail"
                :busy="busy"
                @verify="verify"
                @change="sent = null"
              />
              <form v-else class="form" @submit.prevent="sendRecovery">
                <p class="muted" style="margin: 0">{{ t('login.recoveryHelp') }}</p>
                <PoadField :label="t('common.email')" required>
                  <PoadInput v-model="email" type="email" name="email" autocomplete="email" required />
                </PoadField>
                <PoadButton type="submit" :loading="busy" :disabled="!email || blocked">
                  <PoadIcon name="key-round" :size="16" /> {{ t('login.sendLink') }}
                </PoadButton>
              </form>
            </PoadTab>
          </PoadTabs>

          <Captcha v-if="captcha" ref="widget" :provider="captcha.provider" :site-key="captcha.siteKey" @token="captchaToken = $event" />
        </PoadCard>

        <template v-if="auth.settings">
          <PoadDivider />
          <div class="providers">
            <span class="muted">{{ t('login.or') }}</span>
            <PoadButton v-for="p in auth.oauthProviders" :key="p" variant="outline" block :loading="pending === p" @click="oauth(p)">
              <img v-if="providerLogo(p)" class="provider-logo" :src="providerLogo(p)!" alt="" />
              <PoadIcon v-else name="log-in" :size="16" />
              {{ t('login.continueWith', { provider: providerLabel(p) }) }}
            </PoadButton>
            <span v-if="!auth.oauthProviders.length" class="muted"><Rich :text="t('login.noProvider')" /></span>
            <PoadButton
              v-if="auth.settings.external?.['anonymous_users']"
              variant="text"
              severity="secondary"
              block
              :loading="busy && pending === 'anonymous'"
              :disabled="blocked"
              @click="anonymous"
            >
              <PoadIcon name="user" :size="16" /> {{ t('login.anonymous') }}
            </PoadButton>
          </div>
        </template>
      </section>
    </SignedOut>
  </div>
</template>
