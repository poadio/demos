import { brand } from '../components/common';
import { busy, button, card, field, message, password } from '../components/ui';
import { HOME_SIGNED_IN, auth, poad, run, signOut } from '../core/auth';
import { form, h, input, rich } from '../core/dom';
import { navigate } from '../core/router';
import { t } from '../i18n';
import type { Page } from '../routes';

/** Double authentification : code TOTP pour passer la session en aal2 */
export const MfaPage: Page = () => {
  const factors = (auth.get().user?.factors ?? [])
    .filter((f) => f.status === 'verified')
    .map((f) => ({ id: f.id, label: f.friendly_name || `TOTP ${f.id.slice(0, 8)}` }));
  let factorId: string | null = factors[0]?.id ?? null;
  let code = '';
  const submit = button(t('mfa.verify'), { type: 'submit', disabled: true });
  const codeInput = input({
    mono: true,
    name: 'code',
    inputmode: 'numeric',
    autocomplete: 'one-time-code',
    maxLength: 6,
    required: true,
    autofocus: true,
    oninput: (e: Event) => {
      code = (e.target as HTMLInputElement).value.trim();
      submit.disabled = code.length !== 6;
    },
  });
  const verify = async () => {
    const id = factorId || factors[0]?.id;
    if (!id) return;
    await busy(submit, () => run(() => poad().auth.mfa.challengeAndVerify({ factorId: id, code })));
    codeInput.value = '';
    code = '';
    submit.disabled = true;
  };
  const select =
    factors.length > 1
      ? h('poad-select', { options: factors, optionLabel: 'label', optionValue: 'id', value: factorId, onchange: (e: Event) => e instanceof CustomEvent && (factorId = e.detail as string) })
      : null;
  return h(
    'div',
    { class: 'screen' },
    h(
      'section',
      { class: 'auth' },
      h('div', { class: 'auth-head' }, h('h1', null, t('title.mfa')), h('p', { class: 'lead' }, t('mfa.lead'))),
      card(
        null,
        form(
          verify,
          select && field({ plain: true, label: t('mfa.factor') }, select),
          field({ label: t('common.code'), required: true }, codeInput),
          h('div', { class: 'row' }, submit, button(t('common.signOut'), { variant: 'text', onclick: signOut })),
        ),
      ),
    ),
  );
};

/** Nouveau mot de passe, après le lien de réinitialisation */
export const ResetPage: Page = () => {
  let pass = '';
  let confirm = '';
  const after = () => navigate(auth.get().needsMfa ? '/mfa' : HOME_SIGNED_IN, true);
  const submit = button(t('common.save'), { type: 'submit', disabled: true });
  const confirmField = field({ plain: true, label: t('reset.confirm'), required: true }, password({ name: 'confirm', autocomplete: 'new-password', oninput: (v) => ((confirm = v), check()) }));
  function check(): void {
    submit.disabled = !pass || pass !== confirm;
    (confirmField as HTMLElement & { error: string }).error = confirm && confirm !== pass ? t('reset.differ') : '';
  }
  return h(
    'div',
    { class: 'screen' },
    h(
      'section',
      { class: 'auth' },
      h('div', { class: 'auth-head' }, h('h1', null, t('title.reset')), h('p', { class: 'lead' }, t('reset.lead', { email: auth.get().user?.email ?? '' }))),
      card(
        null,
        form(
          async () => {
            const user = await busy(submit, () => run(() => poad().auth.updateUser({ password: pass }), t('reset.changed')));
            if (user) after();
          },
          field({ plain: true, label: t('reset.new'), required: true }, password({ name: 'password', toggleMask: true, feedback: true, autocomplete: 'new-password', oninput: (v) => ((pass = v), check()) })),
          confirmField,
          h('div', { class: 'row' }, submit, button(t('common.later'), { variant: 'text', onclick: after })),
        ),
      ),
    ),
  );
};

const SAMPLE = 'docker run -p 8080:80 \\\n  -e POAD_URL=https://mon-projet.example.com \\\n  -e POAD_ANON_KEY=eyJ… mon-app';

/** Affichée tant que POAD_URL et POAD_ANON_KEY manquent : comment brancher l'application sur poad */
export const SetupPage: Page = () =>
  h(
    'div',
    { class: 'screen screen-top' },
    h(
      'section',
      { class: 'page setup', style: 'width: 100%; max-width: 620px' },
      h('a', { href: '/', class: 'home-link' }, brand(32)),
      h('h1', null, t('setup.title')),
      message('warning', rich(t('setup.missing'))),
      card(
        null,
        h('ol', null, h('li', null, rich(t('setup.local'))), h('li', null, rich(t('setup.dotenv')))),
        h('p', { class: 'muted' }, t('setup.docker')),
        h('pre', { class: 'json' }, SAMPLE),
      ),
    ),
  );
