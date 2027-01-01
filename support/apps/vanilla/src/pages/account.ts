import type { Result, SessionInfo, TotpEnrollment, User } from '@poadio/client-js';
import { busy, button, card, field, message, password, tag, type PoadButton } from '../components/ui';
import { auth, poad, redirectUrl, run } from '../core/auth';
import { form, h, icon, input, region, type Child } from '../core/dom';
import { providerLabel, providerLogo } from '../core/providers';
import { watch } from '../core/store';
import { intl, t } from '../i18n';
import type { Page } from '../routes';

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

const date = (v: string | null | undefined, style: 'medium' | 'short' = 'medium') =>
  v ? new Intl.DateTimeFormat(intl(), { dateStyle: style, timeStyle: style === 'short' ? 'short' : 'medium' }).format(new Date(v)) : '—';

/** Valeur d'un champ natif, au fil de la saisie */
const typed = (set: (v: string) => void) => (e: Event) => set((e.target as HTMLInputElement).value);

/**
 * Mon compte : profil, sécurité (adresse, mot de passe), MFA (TOTP),
 * identités liées, sessions. La page suit l'utilisateur (USER_UPDATED…) en ne
 * redessinant que les zones qui le montrent : une saisie en cours reste.
 */
export const AccountPage: Page = () => {
  const user = (): User => auth.get().user!;
  const step = <T,>(btn: PoadButton | null, fn: () => Promise<Result<T>>, success?: string) => busy(btn, () => run(fn, success));

  // ─── En-tête ───
  const head = region(() => {
    const u = user();
    return h(
      'div',
      { class: 'row' },
      h('h1', null, (u.user_metadata['name'] as string) || u.email || t('account.anonymousAccount')),
      u.is_anonymous && tag(t('account.anonymousTag'), 'warning'),
      u.email_confirmed_at && tag(t('account.confirmedTag'), 'success'),
    );
  });

  // ─── Profil ───
  const props = region(() => {
    const u = user();
    return h(
      'dl',
      { class: 'props' },
      h('dt', null, t('account.id')),
      h('dd', { class: 'mono' }, u.id),
      h('dt', null, t('account.address')),
      h('dd', null, u.email || '—'),
      u.new_email && [h('dt', null, t('account.newAddress')), h('dd', null, t('account.pending', { email: u.new_email }))],
      h('dt', null, t('account.providers')),
      h('dd', null, (u.app_metadata.providers ?? []).join(', ') || '—'),
      h('dt', null, t('account.createdAt')),
      h('dd', null, date(u.created_at)),
      h('dt', null, t('account.lastSignIn')),
      h('dd', null, date(u.last_sign_in_at)),
    );
  });
  let name = String(user().user_metadata['name'] ?? '');
  /** Langue des e-mails : vide = celle du navigateur */
  let mailLocale = String(user().user_metadata['locale'] ?? '');
  const saveBtn = button(t('common.save'), { type: 'submit' });
  const reloadBtn = button(t('account.reload'), { variant: 'text' }, 'refresh');
  reloadBtn.addEventListener('click', () => void step(reloadBtn, () => poad().auth.getUser()));
  const profileTab = h(
    'div',
    { class: 'stack' },
    card(null, props.el),
    card(
      t('account.metadata'),
      form(
        () => step(saveBtn, () => poad().auth.updateUser({ data: { name, locale: mailLocale || null } }), t('account.profileSaved')),
        field({ label: t('common.name'), hint: t('account.nameHint') }, input({ name: 'name', value: name, oninput: typed((v) => (name = v)) })),
        field(
          { plain: true, label: t('account.locale'), hint: t('account.localeHint') },
          h('poad-select', {
            options: [
              { value: '', label: t('account.localeBrowser') },
              { value: 'fr', label: 'Français' },
              { value: 'en', label: 'English' },
            ],
            optionLabel: 'label',
            optionValue: 'value',
            value: mailLocale,
            onchange: (e: Event) => {
              if (e instanceof CustomEvent) mailLocale = String(e.detail ?? '');
            },
          }),
        ),
        h('div', { class: 'row' }, saveBtn, reloadBtn),
      ),
    ),
  );

  // ─── Sécurité ───
  let newEmail = '';
  let emailCode = '';
  let emailSentTo: string | null = null;
  const emailCard = region(() => {
    const btn = button(emailSentTo ? t('account.confirm') : t('account.sendConfirmation'), { type: 'submit' });
    const body = emailSentTo
      ? form(
          async () => {
            const ok = await step(btn, () => poad().auth.verifyOtp({ email: emailSentTo!, token: emailCode, type: 'email_change' }), t('account.emailChanged'));
            if (ok) {
              emailSentTo = null;
              emailCode = '';
              newEmail = '';
              emailCard.refresh();
            }
          },
          h('p', { class: 'muted', style: 'margin: 0' }, t('account.codeSentTo', { email: emailSentTo })),
          field({ label: t('common.code'), required: true }, input({ mono: true, name: 'ecode', inputmode: 'numeric', maxLength: 6, autocomplete: 'one-time-code', oninput: typed((v) => (emailCode = v.trim())) })),
          h('div', { class: 'row' }, btn, button(t('common.cancel'), { variant: 'text', onclick: () => ((emailSentTo = null), emailCard.refresh()) })),
        )
      : form(
          async () => {
            const ok = await step(btn, () => poad().auth.updateUser({ email: newEmail }, { redirectTo: redirectUrl('/app/account') }), t('account.confirmationSent'));
            if (ok) {
              emailSentTo = newEmail;
              emailCard.refresh();
            }
          },
          field({ label: t('account.newAddress'), required: true }, input({ type: 'email', name: 'nemail', value: newEmail, autocomplete: 'email', oninput: typed((v) => (newEmail = v)) })),
          btn,
        );
    return card(user().is_anonymous ? t('account.addEmail') : t('account.changeEmail'), body);
  });
  let newPassword = '';
  let nonce = '';
  const passBtn = button(t('account.change'), { type: 'submit' });
  const passInput = password({ name: 'npass', toggleMask: true, feedback: true, autocomplete: 'new-password', oninput: (v) => (newPassword = v) });
  const nonceInput = input({ mono: true, name: 'nonce', inputmode: 'numeric', maxLength: 6, oninput: typed((v) => (nonce = v.trim())) });
  const reauthBtn = button(t('account.getCode'), { variant: 'text' });
  reauthBtn.addEventListener('click', () => void step(reauthBtn, () => poad().auth.reauthenticate(), t('account.codeSent')));
  const anonHelp = region(() => user().is_anonymous && message('info', t('account.anonymousHelp')));
  const securityTab = h(
    'div',
    { class: 'stack' },
    anonHelp.el,
    emailCard.el,
    card(
      t('common.password'),
      form(
        async () => {
          const ok = await step(passBtn, () => poad().auth.updateUser({ password: newPassword, nonce: nonce || undefined }), t('account.passwordChanged'));
          if (ok) {
            passInput.value = '';
            nonceInput.value = '';
            newPassword = '';
            nonce = '';
          }
        },
        field({ plain: true, label: t('account.newPassword'), required: true }, passInput),
        field({ label: t('account.reauthCode'), optional: true, optionalText: t('account.ifRequired'), hint: t('account.reauthHint') }, nonceInput),
        h('div', { class: 'row' }, passBtn, reauthBtn),
      ),
    ),
  );

  // ─── MFA ───
  const factorsCard = region(() => {
    const factors = user().factors ?? [];
    const aal = auth.get().claims?.aal;
    return card(
      t('account.totp'),
      h(
        'div',
        { class: 'form' },
        h('div', { class: 'row' }, h('span', { class: 'muted' }, t('account.sessionLevel')), tag(aal ?? '—', aal === 'aal2' ? 'success' : 'neutral')),
        factors.length
          ? [
              h(
                'ul',
                { class: 'list' },
                factors.map((f) => {
                  const remove = button(t('account.remove'), { variant: 'text', severity: 'danger', size: 'sm' }, 'trash-2');
                  remove.addEventListener('click', () => void step(remove, () => poad().auth.mfa.unenroll(f.id), t('account.factorRemoved')));
                  return h(
                    'li',
                    null,
                    icon('smartphone', 18),
                    h('span', { class: 'grow' }, f.friendly_name || 'TOTP', ' ', h('span', { class: 'muted mono' }, f.id.slice(0, 8))),
                    tag(f.status === 'verified' ? t('account.active') : t('account.unverified'), f.status === 'verified' ? 'success' : 'warning'),
                    remove,
                  );
                }),
              ),
              aal !== 'aal2' && h('poad-message', { severity: 'warning', variant: 'soft', size: 'sm' }, t('account.aal2Required')),
            ]
          : h('p', { class: 'muted', style: 'margin: 0' }, t('account.noFactor')),
      ),
    );
  });
  let factorName = '';
  let enrollCode = '';
  let enrollment: TotpEnrollment | null = null;
  let qrUrl: string | null = null;
  /**
   * QR code en URL blob: — le service le donne en data:image/svg+xml non
   * encodé, que le navigateur coupe au premier « # » (couleurs du SVG).
   */
  const qrOf = (qr: string): string => {
    const raw = qr.slice(qr.indexOf(',') + 1);
    let svg = raw;
    try {
      svg = decodeURIComponent(raw);
    } catch {
      /* SVG brut, non encodé */
    }
    return URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  };
  const setEnrollment = (e: TotpEnrollment | null) => {
    if (qrUrl) URL.revokeObjectURL(qrUrl);
    enrollment = e;
    qrUrl = e?.totp.qr_code ? qrOf(e.totp.qr_code) : null;
    enrollCode = '';
    enrollCard.refresh();
  };
  const enrollCard = region(() => {
    if (enrollment) {
      const e = enrollment;
      const activate = button(t('account.activate'), { type: 'submit', disabled: true });
      return card(
        t('account.addFactor'),
        form(
          async () => {
            const ok = await step(activate, () => poad().auth.mfa.challengeAndVerify({ factorId: e.id, code: enrollCode }), t('account.factorEnabled'));
            if (ok) {
              factorName = '';
              setEnrollment(null);
            }
          },
          h('div', { class: 'qr' }, qrUrl && h('img', { src: qrUrl, alt: t('account.qrAlt') }), h('div', null, h('p', { class: 'muted' }, t('account.scan')), h('p', { class: 'mono' }, e.totp.secret))),
          field(
            { label: t('account.appCode'), required: true },
            input({
              mono: true,
              name: 'ecode',
              inputmode: 'numeric',
              maxLength: 6,
              autocomplete: 'one-time-code',
              oninput: typed((v) => {
                enrollCode = v.trim();
                activate.disabled = enrollCode.length !== 6;
              }),
            }),
          ),
          h(
            'div',
            { class: 'row' },
            activate,
            button(t('common.cancel'), {
              variant: 'text',
              onclick: () => {
                setEnrollment(null);
                void run(() => poad().auth.mfa.unenroll(e.id));
              },
            }),
          ),
        ),
      );
    }
    const generate = button(t('account.generateQr'), { type: 'submit' }, 'qr-code');
    return card(
      t('account.addFactor'),
      form(
        async () => {
          const e = await step(generate, () => poad().auth.mfa.enroll({ friendlyName: factorName || undefined }));
          if (e) setEnrollment(e);
        },
        field(
          { label: t('account.factorName'), optional: true, optionalText: t('common.optional') },
          input({ name: 'fname', value: factorName, placeholder: t('account.factorPlaceholder'), oninput: typed((v) => (factorName = v)) }),
        ),
        generate,
      ),
    );
  });
  const mfaTab = h('div', { class: 'stack' }, factorsCard.el, enrollCard.el);

  // ─── Identités ───
  const identitiesZone = region(() => {
    const s = auth.get();
    const identities = user().identities ?? [];
    const linked = new Set(identities.map((i) => i.provider));
    const linkable = s.oauthProviders.filter((p) => !linked.has(p));
    return [
      card(
        null,
        h(
          'ul',
          { class: 'list' },
          identities.map((i) => {
            const remove = button(t('account.remove'), { variant: 'text', severity: 'danger', size: 'sm', disabled: identities.length < 2 }, 'unlink');
            remove.addEventListener('click', () => void step(remove, () => poad().auth.unlinkIdentity(i.identity_id), t('account.identityRemoved')));
            return h(
              'li',
              null,
              h('poad-tag', { value: providerLabel(i.provider), severity: 'info', size: 'sm' }),
              h('span', { class: 'grow' }, i.email || String(i.identity_data?.['email'] ?? '') || i.id),
              h('span', { class: 'muted' }, date(i.last_sign_in_at, 'short')),
              remove,
            );
          }),
          !identities.length && h('li', { class: 'muted' }, t('account.noIdentity')),
        ),
      ),
      linkable.length > 0 &&
        card(
          t('account.linkProvider'),
          h(
            'div',
            { class: 'row' },
            linkable.map((p) => {
              const logo = providerLogo(p);
              const btn = button([logo ? h('img', { class: 'logo', src: logo, alt: '' }) : icon('link', 16), ' ', providerLabel(p)], { variant: 'outline' });
              btn.addEventListener('click', () => void step(btn, () => poad().auth.linkIdentity({ provider: p, redirectTo: redirectUrl('/app/account') })));
              return btn;
            }),
          ),
        ),
    ];
  });
  const identitiesTab = h('div', { class: 'stack' }, identitiesZone.el);

  // ─── Session ───
  let openSessions: SessionInfo[] | null = null;
  const refreshBtn = button(t('account.refresh'), { variant: 'text', size: 'sm' }, 'refresh');
  const loadSessions = async () => {
    const list = await step(refreshBtn, () => poad().auth.listSessions());
    if (list) {
      openSessions = list;
      sessionsList.refresh();
    }
  };
  refreshBtn.addEventListener('click', () => void loadSessions());
  const sessionsList = region(() =>
    h(
      'ul',
      { class: 'list' },
      (openSessions ?? []).map((s) => {
        const close = button(t('account.close'), { variant: 'text', severity: 'danger', size: 'sm' }, 'log-out');
        close.addEventListener('click', async () => {
          const ok = await step(close, () => poad().auth.revokeSession(s.id), s.current ? t('account.signedOut') : t('account.sessionClosed'));
          if (ok && !s.current) await loadSessions();
        });
        return h(
          'li',
          null,
          icon(s.current ? 'check' : 'smartphone', 18),
          h('span', { class: 'grow' }, device(s.user_agent, t('account.unknown')), ' ', h('span', { class: 'muted' }, `· ${s.ip || '—'} · ${date(s.refreshed_at || s.created_at, 'short')}`)),
          s.current && tag(t('account.thisSession'), 'success'),
          tag(s.aal, s.aal === 'aal2' ? 'success' : 'neutral'),
          close,
        );
      }),
      !openSessions?.length && h('li', { class: 'muted' }, openSessions ? t('account.noSession') : t('common.loading')),
    ),
  );
  const signOutBtn = (scope: 'local' | 'others' | 'global', label: string): Child => {
    const msg = { local: t('account.signedOut'), others: t('account.othersClosed'), global: t('account.allClosed') }[scope];
    const btn = button(label, { variant: 'outline', severity: 'danger' });
    btn.addEventListener('click', () => void step(btn, () => poad().auth.signOut({ scope }), msg));
    return btn;
  };
  const sessionTab = h(
    'div',
    { class: 'stack' },
    card(
      t('account.signOutTitle'),
      h('div', { class: 'row' }, signOutBtn('local', t('common.signOut')), signOutBtn('others', t('account.signOutOthers')), signOutBtn('global', t('account.signOutAll'))),
    ),
    card(t('account.openSessions'), sessionsList.el, h('div', { class: 'row', style: 'margin-top: 12px' }, refreshBtn)),
  );

  // ─── Onglets ───
  const count = (n: number) => n || null;
  const mfaTabEl = h('poad-tab', { value: 'mfa', label: t('account.tabMfa'), icon: 'shield', count: count(user().factors?.length ?? 0) }, mfaTab) as HTMLElement & { count: number | null };
  const idTabEl = h('poad-tab', { value: 'identities', label: t('account.tabIdentities'), icon: 'link', count: count(user().identities?.length ?? 0) }, identitiesTab) as HTMLElement & {
    count: number | null;
  };
  const tabsEl = h(
    'poad-tabs',
    { value: 'profile', variant: 'line', scrollable: true },
    h('poad-tab', { value: 'profile', label: t('account.tabProfile'), icon: 'user' }, profileTab),
    h('poad-tab', { value: 'security', label: t('account.tabSecurity'), icon: 'lock' }, securityTab),
    mfaTabEl,
    idTabEl,
    h('poad-tab', { value: 'session', label: t('account.tabSession'), icon: 'key-round' }, sessionTab),
  );
  // Liste des sessions chargée à l'ouverture de l'onglet
  tabsEl.addEventListener('change', (e) => {
    if (e.target === tabsEl && e instanceof CustomEvent && e.detail === 'session') void loadSessions();
  });

  const el = h('section', { class: 'page page-wide account' }, head.el, tabsEl);

  // Utilisateur modifié (profil, facteur, identité…) : seules les zones qui le montrent sont redessinées
  let shown = '';
  let shownProviders = '';
  watch(el, auth, (s) => {
    if (!s.user) return;
    const key = JSON.stringify([s.user, s.claims?.aal]);
    const providers = s.oauthProviders.join(',');
    if (key === shown && providers === shownProviders) return;
    const first = !shown;
    shown = key;
    shownProviders = providers;
    if (first) return;
    head.refresh();
    props.refresh();
    anonHelp.refresh();
    if (!emailSentTo) emailCard.refresh();
    factorsCard.refresh();
    identitiesZone.refresh();
    const f = count(s.user.factors?.length ?? 0);
    const i = count(s.user.identities?.length ?? 0);
    if (mfaTabEl.count !== f) mfaTabEl.count = f;
    if (idTabEl.count !== i) idTabEl.count = i;
  });
  return el;
};
