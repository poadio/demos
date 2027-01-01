<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { PoadButton, PoadCard, PoadField, PoadIcon, PoadInput, PoadMessage, PoadPassword, PoadSelect, PoadTab, PoadTabs, PoadTag } from '@poadio/ui-vue';
import type { Result, SessionInfo, TotpEnrollment, User } from '@poadio/client-js';
import SignedIn from '~/components/SignedIn.vue';
import { useAuth } from '~/core/auth';
import { providerLabel, providerLogo } from '~/core/providers';
import { useI18n } from '~/i18n/use-i18n';
import '~/assets/css/account.css';

/** Profil, sécurité, MFA (TOTP), identités, sessions */
definePageMeta({ title: 'title.account' });

const auth = useAuth();
const { t, intl } = useI18n();
// La garde <SignedIn> ne montre cette page qu'avec une session
const user = computed(() => auth.user as User);
const poad = () => auth.poad!;
const tab = ref<unknown>('profile');
const busy = ref<string | null>(null);

const date = (v: string | null | undefined, style: 'medium' | 'short' = 'medium') =>
  v ? new Intl.DateTimeFormat(intl.value, { dateStyle: style, timeStyle: style === 'short' ? 'short' : 'medium' }).format(new Date(v)) : '—';

/** Navigateur et système, lus grossièrement dans le user-agent */
function device(ua: string | null, unknown: string): string {
  if (!ua) return unknown;
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /Firefox\//.test(ua)
      ? 'Firefox'
      : /Chrome\//.test(ua)
        ? 'Chrome'
        : /Safari\//.test(ua)
          ? 'Safari'
          : /node|undici/i.test(ua)
            ? 'Node.js'
            : (ua.split(/[ /]/)[0] ?? unknown);
  const os = /Mac OS X/.test(ua) ? 'macOS' : /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Linux/.test(ua) ? 'Linux' : '';
  return os ? `${browser} · ${os}` : browser;
}

// Profil
const name = ref(String(auth.user?.user_metadata['name'] ?? ''));
/** Langue des e-mails : vide = celle du navigateur */
const locale = ref<string | null>(String(auth.user?.user_metadata['locale'] ?? ''));
// La session arrive après le rendu serveur : le formulaire prend ses valeurs à ce moment-là
watch(
  () => auth.user?.id,
  () => {
    name.value = String(auth.user?.user_metadata['name'] ?? '');
    locale.value = String(auth.user?.user_metadata['locale'] ?? '');
  },
);
const locales = computed(() => [
  { value: '', label: t('account.localeBrowser') },
  { value: 'fr', label: 'Français' },
  { value: 'en', label: 'English' },
]);

// Sécurité
const newPassword = ref('');
const nonce = ref('');
const newEmail = ref('');
const emailCode = ref('');
const emailSentTo = ref<string | null>(null);

// MFA
const factorName = ref('');
const enrollment = ref<TotpEnrollment | null>(null);
const enrollCode = ref('');
/**
 * QR code en URL blob: — le service le donne en data:image/svg+xml non
 * encodé, que le navigateur coupe au premier « # » (couleurs du SVG).
 */
const qrUrl = ref<string | null>(null);
watch(enrollment, (e) => {
  if (qrUrl.value) URL.revokeObjectURL(qrUrl.value);
  qrUrl.value = null;
  const qr = e?.totp.qr_code;
  if (!qr) return;
  const raw = qr.slice(qr.indexOf(',') + 1);
  let svg = raw;
  try {
    svg = decodeURIComponent(raw);
  } catch {
    /* SVG brut, non encodé */
  }
  qrUrl.value = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
});
onBeforeUnmount(() => qrUrl.value && URL.revokeObjectURL(qrUrl.value));

// Sessions
const openSessions = ref<SessionInfo[] | null>(null);

const factors = computed(() => auth.user?.factors ?? []);
const identities = computed(() => auth.user?.identities ?? []);
const linkable = computed(() => {
  const linked = new Set(identities.value.map((i) => i.provider));
  return auth.oauthProviders.filter((p) => !linked.has(p));
});
const aal = computed(() => auth.claims?.aal);

async function step<T>(key: string, fn: () => Promise<Result<T>>, success?: string): Promise<T | null> {
  busy.value = key;
  try {
    return await auth.run(fn, success);
  } finally {
    busy.value = null;
  }
}

async function loadSessions() {
  const list = await step('sessions', () => poad().auth.listSessions());
  if (list) openSessions.value = list;
}

// Liste des sessions chargée à l'ouverture de l'onglet
watch(tab, (v) => v === 'session' && void loadSessions());

const saveProfile = () => step('profile', () => poad().auth.updateUser({ data: { name: name.value, locale: locale.value || null } }), t('account.profileSaved'));

async function changePassword() {
  const ok = await step('password', () => poad().auth.updateUser({ password: newPassword.value, nonce: nonce.value || undefined }), t('account.passwordChanged'));
  if (ok) {
    newPassword.value = '';
    nonce.value = '';
  }
}

async function changeEmail() {
  const ok = await step('email', () => poad().auth.updateUser({ email: newEmail.value }, { redirectTo: auth.redirect('/app/account') }), t('account.confirmationSent'));
  if (ok) emailSentTo.value = newEmail.value;
}

async function confirmEmail() {
  const to = emailSentTo.value;
  if (!to) return;
  const ok = await step('email', () => poad().auth.verifyOtp({ email: to, token: emailCode.value, type: 'email_change' }), t('account.emailChanged'));
  if (ok) {
    emailSentTo.value = null;
    emailCode.value = '';
    newEmail.value = '';
  }
}

async function enroll() {
  const e = await step('enroll', () => poad().auth.mfa.enroll({ friendlyName: factorName.value || undefined }));
  if (e) enrollment.value = e;
}

async function confirmEnroll() {
  const e = enrollment.value;
  if (!e) return;
  const ok = await step('enroll', () => poad().auth.mfa.challengeAndVerify({ factorId: e.id, code: enrollCode.value }), t('account.factorEnabled'));
  if (ok) {
    enrollment.value = null;
    enrollCode.value = '';
    factorName.value = '';
  }
}

async function cancelEnroll() {
  const e = enrollment.value;
  enrollment.value = null;
  if (e) await auth.run(() => poad().auth.mfa.unenroll(e.id));
}

async function revokeSession(s: SessionInfo) {
  const ok = await step(`revoke-${s.id}`, () => poad().auth.revokeSession(s.id), s.current ? t('account.signedOut') : t('account.sessionClosed'));
  if (ok && !s.current) await loadSessions();
}

function signOut(scope: 'local' | 'others' | 'global') {
  const msg = { local: t('account.signedOut'), others: t('account.othersClosed'), global: t('account.allClosed') }[scope];
  void step(`signout-${scope}`, () => poad().auth.signOut({ scope }), msg);
}
</script>

<template>
  <SignedIn>
    <section v-if="auth.user" class="page page-wide account">
      <div class="row">
        <h1>{{ (user.user_metadata['name'] as string) || user.email || t('account.anonymousAccount') }}</h1>
        <PoadTag v-if="user.is_anonymous" :value="t('account.anonymousTag')" severity="warning" size="sm" />
        <PoadTag v-if="user.email_confirmed_at" :value="t('account.confirmedTag')" severity="success" size="sm" />
      </div>

      <PoadTabs v-model="tab" variant="line" scrollable>
        <!-- Profil -->
        <PoadTab value="profile" :label="t('account.tabProfile')" icon="user">
          <div class="stack">
            <PoadCard>
              <dl class="props">
                <dt>{{ t('account.id') }}</dt>
                <dd class="mono">{{ user.id }}</dd>
                <dt>{{ t('account.address') }}</dt>
                <dd>{{ user.email || '—' }}</dd>
                <template v-if="user.new_email">
                  <dt>{{ t('account.newAddress') }}</dt>
                  <dd>{{ t('account.pending', { email: user.new_email }) }}</dd>
                </template>
                <dt>{{ t('account.providers') }}</dt>
                <dd>{{ (user.app_metadata.providers ?? []).join(', ') || '—' }}</dd>
                <dt>{{ t('account.createdAt') }}</dt>
                <dd>{{ date(user.created_at) }}</dd>
                <dt>{{ t('account.lastSignIn') }}</dt>
                <dd>{{ date(user.last_sign_in_at) }}</dd>
              </dl>
            </PoadCard>
            <PoadCard :header="t('account.metadata')">
              <form class="form" @submit.prevent="saveProfile">
                <PoadField :label="t('common.name')" :hint="t('account.nameHint')">
                  <PoadInput v-model="name" name="name" />
                </PoadField>
                <PoadField plain :label="t('account.locale')" :hint="t('account.localeHint')">
                  <PoadSelect v-model="locale" :options="locales" option-label="label" option-value="value" />
                </PoadField>
                <div class="row">
                  <PoadButton type="submit" :loading="busy === 'profile'">{{ t('common.save') }}</PoadButton>
                  <PoadButton type="button" variant="text" :loading="busy === 'reload'" @click="step('reload', () => poad().auth.getUser())">
                    <PoadIcon name="refresh" :size="16" /> {{ t('account.reload') }}
                  </PoadButton>
                </div>
              </form>
            </PoadCard>
          </div>
        </PoadTab>

        <!-- Sécurité -->
        <PoadTab value="security" :label="t('account.tabSecurity')" icon="lock">
          <div class="stack">
            <PoadMessage v-if="user.is_anonymous" severity="info" variant="soft">{{ t('account.anonymousHelp') }}</PoadMessage>
            <PoadCard :header="user.is_anonymous ? t('account.addEmail') : t('account.changeEmail')">
              <form v-if="emailSentTo" class="form" @submit.prevent="confirmEmail">
                <p class="muted" style="margin: 0">{{ t('account.codeSentTo', { email: emailSentTo }) }}</p>
                <PoadField :label="t('common.code')" required>
                  <PoadInput v-model="emailCode" mono name="ecode" inputmode="numeric" maxlength="6" autocomplete="one-time-code" />
                </PoadField>
                <div class="row">
                  <PoadButton type="submit" :loading="busy === 'email'" :disabled="emailCode.length !== 6">{{ t('account.confirm') }}</PoadButton>
                  <PoadButton type="button" variant="text" @click="emailSentTo = null">{{ t('common.cancel') }}</PoadButton>
                </div>
              </form>
              <form v-else class="form" @submit.prevent="changeEmail">
                <PoadField :label="t('account.newAddress')" required>
                  <PoadInput v-model="newEmail" type="email" name="nemail" autocomplete="email" />
                </PoadField>
                <PoadButton type="submit" :loading="busy === 'email'" :disabled="!newEmail">{{ t('account.sendConfirmation') }}</PoadButton>
              </form>
            </PoadCard>
            <PoadCard :header="t('common.password')">
              <form class="form" @submit.prevent="changePassword">
                <PoadField plain :label="t('account.newPassword')" required>
                  <PoadPassword v-model="newPassword" name="npass" toggle-mask feedback autocomplete="new-password" />
                </PoadField>
                <PoadField :label="t('account.reauthCode')" optional :optional-text="t('account.ifRequired')" :hint="t('account.reauthHint')">
                  <PoadInput v-model="nonce" mono name="nonce" inputmode="numeric" maxlength="6" />
                </PoadField>
                <div class="row">
                  <PoadButton type="submit" :loading="busy === 'password'" :disabled="!newPassword">{{ t('account.change') }}</PoadButton>
                  <PoadButton type="button" variant="text" :loading="busy === 'reauth'" :disabled="!user.email" @click="step('reauth', () => poad().auth.reauthenticate(), t('account.codeSent'))">
                    {{ t('account.getCode') }}
                  </PoadButton>
                </div>
              </form>
            </PoadCard>
          </div>
        </PoadTab>

        <!-- MFA -->
        <PoadTab value="mfa" :label="t('account.tabMfa')" icon="shield" :count="factors.length || undefined">
          <div class="stack">
            <PoadCard :header="t('account.totp')">
              <div class="form">
                <div class="row">
                  <span class="muted">{{ t('account.sessionLevel') }}</span>
                  <PoadTag :value="aal ?? '—'" :severity="aal === 'aal2' ? 'success' : 'neutral'" size="sm" />
                </div>
                <template v-if="factors.length">
                  <ul class="list">
                    <li v-for="f in factors" :key="f.id">
                      <PoadIcon name="smartphone" :size="18" />
                      <span class="grow">{{ f.friendly_name || 'TOTP' }} <span class="muted mono">{{ f.id.slice(0, 8) }}</span></span>
                      <PoadTag
                        :value="f.status === 'verified' ? t('account.active') : t('account.unverified')"
                        :severity="f.status === 'verified' ? 'success' : 'warning'"
                        size="sm"
                      />
                      <PoadButton
                        variant="text"
                        severity="danger"
                        size="sm"
                        :loading="busy === `factor-${f.id}`"
                        @click="step(`factor-${f.id}`, () => poad().auth.mfa.unenroll(f.id), t('account.factorRemoved'))"
                      >
                        <PoadIcon name="trash-2" :size="16" /> {{ t('account.remove') }}
                      </PoadButton>
                    </li>
                  </ul>
                  <PoadMessage v-if="aal !== 'aal2'" severity="warning" variant="soft" size="sm">{{ t('account.aal2Required') }}</PoadMessage>
                </template>
                <p v-else class="muted" style="margin: 0">{{ t('account.noFactor') }}</p>
              </div>
            </PoadCard>

            <PoadCard :header="t('account.addFactor')">
              <form v-if="enrollment" class="form" @submit.prevent="confirmEnroll">
                <div class="qr">
                  <img v-if="qrUrl" :src="qrUrl" :alt="t('account.qrAlt')" />
                  <div>
                    <p class="muted">{{ t('account.scan') }}</p>
                    <p class="mono">{{ enrollment.totp.secret }}</p>
                  </div>
                </div>
                <PoadField :label="t('account.appCode')" required>
                  <PoadInput v-model="enrollCode" mono name="ecode" inputmode="numeric" maxlength="6" autocomplete="one-time-code" />
                </PoadField>
                <div class="row">
                  <PoadButton type="submit" :loading="busy === 'enroll'" :disabled="enrollCode.length !== 6">{{ t('account.activate') }}</PoadButton>
                  <PoadButton type="button" variant="text" @click="cancelEnroll">{{ t('common.cancel') }}</PoadButton>
                </div>
              </form>
              <form v-else class="form" @submit.prevent="enroll">
                <PoadField :label="t('account.factorName')" optional :optional-text="t('common.optional')">
                  <PoadInput v-model="factorName" name="fname" :placeholder="t('account.factorPlaceholder')" />
                </PoadField>
                <PoadButton type="submit" :loading="busy === 'enroll'"><PoadIcon name="qr-code" :size="16" /> {{ t('account.generateQr') }}</PoadButton>
              </form>
            </PoadCard>
          </div>
        </PoadTab>

        <!-- Identités -->
        <PoadTab value="identities" :label="t('account.tabIdentities')" icon="link" :count="identities.length || undefined">
          <div class="stack">
            <PoadCard>
              <ul class="list">
                <li v-for="i in identities" :key="i.identity_id">
                  <PoadTag :value="providerLabel(i.provider)" severity="info" size="sm" />
                  <span class="grow">{{ i.email || String(i.identity_data?.['email'] ?? '') || i.id }}</span>
                  <span class="muted">{{ date(i.last_sign_in_at, 'short') }}</span>
                  <PoadButton
                    variant="text"
                    severity="danger"
                    size="sm"
                    :disabled="identities.length < 2"
                    :loading="busy === `unlink-${i.identity_id}`"
                    @click="step(`unlink-${i.identity_id}`, () => poad().auth.unlinkIdentity(i.identity_id), t('account.identityRemoved'))"
                  >
                    <PoadIcon name="unlink" :size="16" /> {{ t('account.remove') }}
                  </PoadButton>
                </li>
                <li v-if="!identities.length" class="muted">{{ t('account.noIdentity') }}</li>
              </ul>
            </PoadCard>
            <PoadCard v-if="linkable.length" :header="t('account.linkProvider')">
              <div class="row">
                <PoadButton
                  v-for="p in linkable"
                  :key="p"
                  variant="outline"
                  :loading="busy === `link-${p}`"
                  @click="step(`link-${p}`, () => poad().auth.linkIdentity({ provider: p, redirectTo: auth.redirect('/app/account') }))"
                >
                  <img v-if="providerLogo(p)" class="logo" :src="providerLogo(p)!" alt="" />
                  <PoadIcon v-else name="link" :size="16" />
                  {{ providerLabel(p) }}
                </PoadButton>
              </div>
            </PoadCard>
          </div>
        </PoadTab>

        <!-- Session -->
        <PoadTab value="session" :label="t('account.tabSession')" icon="key-round">
          <div class="stack">
            <PoadCard :header="t('account.signOutTitle')">
              <div class="row">
                <PoadButton variant="outline" severity="danger" :loading="busy === 'signout-local'" @click="signOut('local')">{{ t('common.signOut') }}</PoadButton>
                <PoadButton variant="outline" severity="danger" :loading="busy === 'signout-others'" @click="signOut('others')">{{ t('account.signOutOthers') }}</PoadButton>
                <PoadButton variant="outline" severity="danger" :loading="busy === 'signout-global'" @click="signOut('global')">{{ t('account.signOutAll') }}</PoadButton>
              </div>
            </PoadCard>
            <PoadCard :header="t('account.openSessions')">
              <ul class="list">
                <li v-for="s in openSessions ?? []" :key="s.id">
                  <PoadIcon :name="s.current ? 'check' : 'smartphone'" :size="18" />
                  <span class="grow">
                    {{ device(s.user_agent, t('account.unknown')) }}
                    <span class="muted">· {{ s.ip || '—' }} · {{ date(s.refreshed_at || s.created_at, 'short') }}</span>
                  </span>
                  <PoadTag v-if="s.current" :value="t('account.thisSession')" severity="success" size="sm" />
                  <PoadTag :value="s.aal" :severity="s.aal === 'aal2' ? 'success' : 'neutral'" size="sm" />
                  <PoadButton variant="text" severity="danger" size="sm" :loading="busy === `revoke-${s.id}`" @click="revokeSession(s)">
                    <PoadIcon name="log-out" :size="16" /> {{ t('account.close') }}
                  </PoadButton>
                </li>
                <li v-if="!openSessions?.length" class="muted">{{ openSessions ? t('account.noSession') : t('common.loading') }}</li>
              </ul>
              <div class="row" style="margin-top: 12px">
                <PoadButton variant="text" size="sm" :loading="busy === 'sessions'" @click="loadSessions">
                  <PoadIcon name="refresh" :size="16" /> {{ t('account.refresh') }}
                </PoadButton>
              </div>
            </PoadCard>
          </div>
        </PoadTab>
      </PoadTabs>
    </section>
  </SignedIn>
</template>
