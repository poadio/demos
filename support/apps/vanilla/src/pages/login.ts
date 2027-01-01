import type { Result } from '@poadio/client-js';
import { brand } from '../components/common';
import { captcha as captchaWidget } from '../components/captcha';
import { busy, button, card, field, message, password as passwordField, tabs, type PoadButton } from '../components/ui';
import { auth, poad, redirectUrl, run } from '../core/auth';
import { form, h, icon, input, region, rich, type Child } from '../core/dom';
import { providerLabel, providerLogo } from '../core/providers';
import { watch } from '../core/store';
import { t, type MessageKey } from '../i18n';
import type { Page } from '../routes';

type Sent = { email: string; type: 'signup' | 'email' | 'recovery' };

/**
 * Connexion : mot de passe, inscription, lien magique (avec son code), oubli,
 * fournisseurs OAuth proposés par le projet (/settings), sans compte si le
 * projet l'autorise, CAPTCHA s'il est exigé.
 */
export const LoginPage: Page = () => {
  const s = { tab: 'password', email: '', password: '', name: '', code: '', sent: null as Sent | null, captchaToken: null as string | null };

  /** CAPTCHA exigé par le service (/settings) */
  const c = auth.get().settings?.captcha;
  const widget = c && c.site_key ? captchaWidget(c.provider, c.site_key, (tok) => (s.captchaToken = tok)) : null;
  const token = () => s.captchaToken ?? undefined;
  /** Envoi impossible tant que le CAPTCHA exigé n'est pas résolu */
  const blocked = () => Boolean(widget) && !s.captchaToken;

  async function call<T>(btn: PoadButton | null, fn: () => Promise<Result<T>>, success?: string): Promise<T | null> {
    try {
      return await busy(btn, () => run(fn, success));
    } finally {
      widget?.reset();
    }
  }

  const emailInput = (autocomplete: string) =>
    field(
      { label: t('common.email'), required: true },
      input({ type: 'email', name: 'email', value: s.email, autocomplete, required: true, oninput: (e: Event) => (s.email = (e.target as HTMLInputElement).value) }),
    );

  /** Formulaire du code reçu par e-mail (après un envoi) */
  const codeForm = (label: MessageKey, canResend = false): Child => {
    const submit = button(t('login.validate'), { type: 'submit', disabled: true });
    const verify = async () => {
      if (!s.sent) return;
      const sent = s.sent;
      const ok = await call(submit, () => poad().auth.verifyOtp({ email: sent.email, token: s.code, type: sent.type }));
      if (ok) {
        s.sent = null;
        s.code = '';
      }
    };
    const resend = button(t('login.resend'), { variant: 'text' });
    resend.addEventListener('click', () => {
      if (s.sent?.type === 'signup') {
        const email = s.sent.email;
        void call(resend, () => poad().auth.resend({ type: 'signup', email, redirectTo: redirectUrl('/app'), captchaToken: token() }), t('login.resent'));
      }
    });
    const mail = auth.get().config?.mail;
    return form(
      verify,
      message('info', t('login.sentTo', { email: s.sent?.email ?? '' }), ' ', mail && h('a', { href: mail, target: '_blank', rel: 'noopener' }, t('login.openMailbox'))),
      field(
        { label: t(label), required: true },
        input({
          mono: true,
          name: 'code',
          inputmode: 'numeric',
          autocomplete: 'one-time-code',
          maxLength: 6,
          required: true,
          oninput: (e: Event) => {
            s.code = (e.target as HTMLInputElement).value.trim();
            submit.disabled = s.code.length !== 6;
          },
        }),
      ),
      h('div', { class: 'row' }, submit, canResend && resend, button(t('login.changeEmail'), { variant: 'text', onclick: () => setSent(null) })),
    );
  };

  // ─── Mot de passe ───
  const signInBtn = button(t('common.signIn'), { type: 'submit' }, 'log-in');
  const passwordTab = form(
    () => call(signInBtn, () => poad().auth.signInWithPassword({ email: s.email, password: s.password, captchaToken: token() })),
    emailInput('username'),
    field({ plain: true, label: t('common.password'), required: true }, passwordField({ name: 'password', toggleMask: true, autocomplete: 'current-password', oninput: (v) => (s.password = v) })),
    h('div', { class: 'row' }, signInBtn, button(t('login.forgot'), { variant: 'text', onclick: () => select('recovery') })),
  );

  // ─── Inscription ───
  const signup = region(() => {
    if (s.sent?.type === 'signup') return codeForm('login.codeSignup', true);
    const btn = button(t('login.create'), { type: 'submit' }, 'user-plus');
    return form(
      async () => {
        const data = await call(btn, () =>
          poad().auth.signUp({ email: s.email, password: s.password, data: s.name ? { name: s.name } : {}, redirectTo: redirectUrl('/app'), captchaToken: token() }),
        );
        if (data && !data.session) setSent({ email: s.email, type: 'signup' });
      },
      field(
        { label: t('common.name'), optional: true, optionalText: t('common.optional') },
        input({ name: 'name', value: s.name, autocomplete: 'name', oninput: (e: Event) => (s.name = (e.target as HTMLInputElement).value) }),
      ),
      emailInput('email'),
      field(
        { plain: true, label: t('common.password'), required: true, hint: t('login.minLength') },
        passwordField({ name: 'password', toggleMask: true, feedback: true, autocomplete: 'new-password', oninput: (v) => (s.password = v) }),
      ),
      btn,
    );
  });

  // ─── Lien magique ───
  const otp = region(() => {
    if (s.sent?.type === 'email') return codeForm('login.codeOtp');
    const btn = button(t('login.send'), { type: 'submit' }, 'mail');
    return form(
      async () => {
        const data = await call(btn, () => poad().auth.signInWithOtp({ email: s.email, redirectTo: redirectUrl('/app'), captchaToken: token() }), t('login.emailSent'));
        if (data) setSent({ email: s.email, type: 'email' });
      },
      h('p', { class: 'muted', style: 'margin: 0' }, t('login.otpHelp')),
      emailInput('email'),
      btn,
    );
  });

  // ─── Oubli ───
  const recovery = region(() => {
    if (s.sent?.type === 'recovery') return codeForm('login.codeRecovery');
    const btn = button(t('login.sendLink'), { type: 'submit' }, 'key-round');
    return form(
      async () => {
        const data = await call(btn, () => poad().auth.resetPasswordForEmail(s.email, { redirectTo: redirectUrl('/reset'), captchaToken: token() }), t('login.recoverySent'));
        if (data) setSent({ email: s.email, type: 'recovery' });
      },
      h('p', { class: 'muted', style: 'margin: 0' }, t('login.recoveryHelp')),
      emailInput('email'),
      btn,
    );
  });

  function setSent(sent: Sent | null): void {
    s.sent = sent;
    s.code = '';
    signup.refresh();
    otp.refresh();
    recovery.refresh();
  }

  const tabsEl = tabs(
    [
      { value: 'password', label: t('login.tabPassword'), content: passwordTab },
      { value: 'signup', label: t('login.tabSignup'), content: signup.el },
      { value: 'otp', label: t('login.tabOtp'), content: otp.el },
      { value: 'recovery', label: t('login.tabRecovery'), content: recovery.el },
    ],
    { value: s.tab, stretch: true, scrollable: true, onchange: (v) => select(v, false) },
  );

  function select(value: string, move = true): void {
    s.tab = value;
    if (move) tabsEl.value = value;
    if (s.sent) setSent(null);
  }

  // ─── Fournisseurs, sans compte (d'après /settings, qui peut arriver après le rendu) ───
  let pendingProvider: string | null = null;
  const providers = region(() => {
    const st = auth.get();
    if (!st.settings) return null;
    const oauth = st.oauthProviders.map((p) => {
      const logo = providerLogo(p);
      const btn = button([logo ? h('img', { class: 'provider-logo', src: logo, alt: '' }) : icon('log-in', 16), ' ', t('login.continueWith', { provider: providerLabel(p) })], {
        variant: 'outline',
        block: true,
        loading: pendingProvider === p,
      });
      btn.addEventListener('click', () => {
        // La page part chez le fournisseur : l'indicateur reste jusqu'au départ
        pendingProvider = p;
        btn.loading = true;
        void run(() => poad().auth.signInWithOAuth({ provider: p, redirectTo: redirectUrl('/app') }));
      });
      return btn;
    });
    const anon = st.settings.external?.['anonymous_users']
      ? (() => {
          const btn = button(t('login.anonymous'), { variant: 'text', severity: 'secondary', block: true }, 'user');
          btn.addEventListener('click', () => {
            if (blocked()) return;
            void call(btn, () => poad().auth.signInAnonymously({ captchaToken: token() }));
          });
          return btn;
        })()
      : null;
    return [
      h('poad-divider'),
      h('div', { class: 'providers' }, h('span', { class: 'muted' }, t('login.or')), oauth, !oauth.length && h('span', { class: 'muted' }, rich(t('login.noProvider'))), anon),
    ];
  });
  let hadSettings = Boolean(auth.get().settings);

  const el = h(
    'div',
    { class: 'screen' },
    h(
      'section',
      { class: 'auth' },
      h('div', { class: 'auth-head' }, h('a', { href: '/' }, brand(32)), h('h1', null, t('login.title')), h('p', { class: 'essai' }, 'En local, entrez avec ', h('b', null, 'lea@support.test'), ' (cliente) ou ', h('b', null, 'sam@support.test'), ' (équipe), mot de passe ', h('b', null, 'support-demo'), '.')),
      card(null, tabsEl, widget?.el),
      providers.el,
    ),
  );
  watch(el, auth, (st) => {
    if (Boolean(st.settings) !== hadSettings) {
      hadSettings = Boolean(st.settings);
      providers.refresh();
    }
  });
  return el;
};
