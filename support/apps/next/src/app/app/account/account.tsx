'use client';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { PoadButton, PoadCard, PoadField, PoadIcon, PoadInput, PoadMessage, PoadPassword, PoadSelect, PoadTab, PoadTabs, PoadTag } from '@poadio/ui-react';
import type { Result, SessionInfo, TotpEnrollment, User } from '@poadio/client-js';
import { useAuth } from '@/core/auth';
import { providerLabel, providerLogo } from '@/core/providers';
import { useI18n } from '@/i18n/client';
import './account.css';

const submit = (fn: () => unknown) => (e: FormEvent) => {
  e.preventDefault();
  void fn();
};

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
            : ua.split(/[ /]/)[0];
  const os = /Mac OS X/.test(ua) ? 'macOS' : /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Linux/.test(ua) ? 'Linux' : '';
  return os ? `${browser} · ${os}` : browser;
}

export function Account() {
  const auth = useAuth();
  const user = auth.user;
  // La garde <SignedIn> ne rend cette page qu'avec une session
  return user ? <AccountTabs user={user} /> : null;
}

function AccountTabs({ user }: { user: User }) {
  const auth = useAuth();
  const { t, intl } = useI18n();
  const poad = auth.poad!;
  const [tab, setTab] = useState<unknown>('profile');
  const [busy, setBusy] = useState<string | null>(null);
  const date = (v: string | null | undefined, style: 'medium' | 'short' = 'medium') =>
    v ? new Intl.DateTimeFormat(intl, { dateStyle: style, timeStyle: style === 'short' ? 'short' : 'medium' }).format(new Date(v)) : '—';

  // Profil
  const [name, setName] = useState(String(user.user_metadata['name'] ?? ''));
  /** Langue des e-mails : vide = celle du navigateur */
  const [locale, setLocale] = useState<string | null>(String(user.user_metadata['locale'] ?? ''));
  const locales = [
    { value: '', label: t('account.localeBrowser') },
    { value: 'fr', label: 'Français' },
    { value: 'en', label: 'English' },
  ];

  // Sécurité
  const [newPassword, setNewPassword] = useState('');
  const [nonce, setNonce] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [emailCode, setEmailCode] = useState('');
  const [emailSentTo, setEmailSentTo] = useState<string | null>(null);

  // MFA
  const [factorName, setFactorName] = useState('');
  const [enrollment, setEnrollment] = useState<TotpEnrollment | null>(null);
  const [enrollCode, setEnrollCode] = useState('');
  /**
   * QR code en URL blob: — le service le donne en data:image/svg+xml non
   * encodé, que le navigateur coupe au premier « # » (couleurs du SVG).
   */
  const qrUrl = useMemo(() => {
    const qr = enrollment?.totp.qr_code;
    if (!qr) return null;
    const raw = qr.slice(qr.indexOf(',') + 1);
    let svg = raw;
    try {
      svg = decodeURIComponent(raw);
    } catch {
      /* SVG brut, non encodé */
    }
    return URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  }, [enrollment]);
  useEffect(() => () => {
    if (qrUrl) URL.revokeObjectURL(qrUrl);
  }, [qrUrl]);

  // Sessions
  const [openSessions, setOpenSessions] = useState<SessionInfo[] | null>(null);

  const factors = user.factors ?? [];
  const identities = user.identities ?? [];
  const linked = new Set(identities.map((i) => i.provider));
  const linkable = auth.oauthProviders.filter((p) => !linked.has(p));
  const aal = auth.claims?.aal;

  const step = useCallback(
    async <T,>(key: string, fn: () => Promise<Result<T>>, success?: string): Promise<T | null> => {
      setBusy(key);
      try {
        return await auth.run(fn, success);
      } finally {
        setBusy(null);
      }
    },
    [auth],
  );

  const loadSessions = useCallback(async () => {
    const list = await step('sessions', () => poad.auth.listSessions());
    if (list) setOpenSessions(list);
  }, [step, poad]);

  // Liste des sessions chargée à l'ouverture de l'onglet
  useEffect(() => {
    if (tab === 'session') void loadSessions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const saveProfile = () => step('profile', () => poad.auth.updateUser({ data: { name, locale: locale || null } }), t('account.profileSaved'));

  const changePassword = async () => {
    const ok = await step('password', () => poad.auth.updateUser({ password: newPassword, nonce: nonce || undefined }), t('account.passwordChanged'));
    if (ok) {
      setNewPassword('');
      setNonce('');
    }
  };

  const changeEmail = async () => {
    const ok = await step('email', () => poad.auth.updateUser({ email: newEmail }, { redirectTo: auth.redirect('/app/account') }), t('account.confirmationSent'));
    if (ok) setEmailSentTo(newEmail);
  };

  const confirmEmail = async () => {
    if (!emailSentTo) return;
    const ok = await step('email', () => poad.auth.verifyOtp({ email: emailSentTo, token: emailCode, type: 'email_change' }), t('account.emailChanged'));
    if (ok) {
      setEmailSentTo(null);
      setEmailCode('');
      setNewEmail('');
    }
  };

  const enroll = async () => {
    const e = await step('enroll', () => poad.auth.mfa.enroll({ friendlyName: factorName || undefined }));
    if (e) setEnrollment(e);
  };

  const confirmEnroll = async () => {
    if (!enrollment) return;
    const ok = await step('enroll', () => poad.auth.mfa.challengeAndVerify({ factorId: enrollment.id, code: enrollCode }), t('account.factorEnabled'));
    if (ok) {
      setEnrollment(null);
      setEnrollCode('');
      setFactorName('');
    }
  };

  const cancelEnroll = async () => {
    const e = enrollment;
    setEnrollment(null);
    if (e) await auth.run(() => poad.auth.mfa.unenroll(e.id));
  };

  const revokeSession = async (s: SessionInfo) => {
    const ok = await step(`revoke-${s.id}`, () => poad.auth.revokeSession(s.id), s.current ? t('account.signedOut') : t('account.sessionClosed'));
    if (ok && !s.current) await loadSessions();
  };

  const signOut = (scope: 'local' | 'others' | 'global') => {
    const msg = { local: t('account.signedOut'), others: t('account.othersClosed'), global: t('account.allClosed') }[scope];
    void step(`signout-${scope}`, () => poad.auth.signOut({ scope }), msg);
  };

  return (
    <section className="page page-wide account">
      <div className="row">
        <h1>{(user.user_metadata['name'] as string) || user.email || t('account.anonymousAccount')}</h1>
        {user.is_anonymous && <PoadTag value={t('account.anonymousTag')} severity="warning" size="sm" />}
        {user.email_confirmed_at && <PoadTag value={t('account.confirmedTag')} severity="success" size="sm" />}
      </div>

      <PoadTabs value={tab} onValueChange={setTab} variant="line" scrollable>
        {/* Profil */}
        <PoadTab value="profile" label={t('account.tabProfile')} icon="user">
          <div className="stack">
            <PoadCard>
              <dl className="props">
                <dt>{t('account.id')}</dt>
                <dd className="mono">{user.id}</dd>
                <dt>{t('account.address')}</dt>
                <dd>{user.email || '—'}</dd>
                {user.new_email && (
                  <>
                    <dt>{t('account.newAddress')}</dt>
                    <dd>{t('account.pending', { email: user.new_email })}</dd>
                  </>
                )}
                <dt>{t('account.providers')}</dt>
                <dd>{(user.app_metadata.providers ?? []).join(', ') || '—'}</dd>
                <dt>{t('account.createdAt')}</dt>
                <dd>{date(user.created_at)}</dd>
                <dt>{t('account.lastSignIn')}</dt>
                <dd>{date(user.last_sign_in_at)}</dd>
              </dl>
            </PoadCard>
            <PoadCard header={t('account.metadata')}>
              <form className="form" onSubmit={submit(saveProfile)}>
                <PoadField label={t('common.name')} hint={t('account.nameHint')}>
                  <PoadInput name="name" value={name} onChange={(e) => setName(e.target.value)} />
                </PoadField>
                <PoadField plain label={t('account.locale')} hint={t('account.localeHint')}>
                  <PoadSelect options={locales} optionLabel="label" optionValue="value" value={locale} onChange={(v) => setLocale(v as string | null)} />
                </PoadField>
                <div className="row">
                  <PoadButton type="submit" loading={busy === 'profile'}>
                    {t('common.save')}
                  </PoadButton>
                  <PoadButton type="button" variant="text" loading={busy === 'reload'} onClick={() => void step('reload', () => poad.auth.getUser())}>
                    <PoadIcon name="refresh" size={16} /> {t('account.reload')}
                  </PoadButton>
                </div>
              </form>
            </PoadCard>
          </div>
        </PoadTab>

        {/* Sécurité */}
        <PoadTab value="security" label={t('account.tabSecurity')} icon="lock">
          <div className="stack">
            {user.is_anonymous && (
              <PoadMessage severity="info" variant="soft">
                {t('account.anonymousHelp')}
              </PoadMessage>
            )}
            <PoadCard header={user.is_anonymous ? t('account.addEmail') : t('account.changeEmail')}>
              {emailSentTo ? (
                <form className="form" onSubmit={submit(confirmEmail)}>
                  <p className="muted" style={{ margin: 0 }}>
                    {t('account.codeSentTo', { email: emailSentTo })}
                  </p>
                  <PoadField label={t('common.code')} required>
                    <PoadInput mono name="ecode" value={emailCode} onChange={(e) => setEmailCode(e.target.value)} inputMode="numeric" maxLength={6} autoComplete="one-time-code" />
                  </PoadField>
                  <div className="row">
                    <PoadButton type="submit" loading={busy === 'email'} disabled={emailCode.length !== 6}>
                      {t('account.confirm')}
                    </PoadButton>
                    <PoadButton type="button" variant="text" onClick={() => setEmailSentTo(null)}>
                      {t('common.cancel')}
                    </PoadButton>
                  </div>
                </form>
              ) : (
                <form className="form" onSubmit={submit(changeEmail)}>
                  <PoadField label={t('account.newAddress')} required>
                    <PoadInput type="email" name="nemail" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} autoComplete="email" />
                  </PoadField>
                  <PoadButton type="submit" loading={busy === 'email'} disabled={!newEmail}>
                    {t('account.sendConfirmation')}
                  </PoadButton>
                </form>
              )}
            </PoadCard>
            <PoadCard header={t('common.password')}>
              <form className="form" onSubmit={submit(changePassword)}>
                <PoadField plain label={t('account.newPassword')} required>
                  <PoadPassword name="npass" value={newPassword} onValueChange={setNewPassword} toggleMask feedback autoComplete="new-password" />
                </PoadField>
                <PoadField label={t('account.reauthCode')} optional optionalText={t('account.ifRequired')} hint={t('account.reauthHint')}>
                  <PoadInput mono name="nonce" value={nonce} onChange={(e) => setNonce(e.target.value)} inputMode="numeric" maxLength={6} />
                </PoadField>
                <div className="row">
                  <PoadButton type="submit" loading={busy === 'password'} disabled={!newPassword}>
                    {t('account.change')}
                  </PoadButton>
                  <PoadButton
                    type="button"
                    variant="text"
                    loading={busy === 'reauth'}
                    disabled={!user.email}
                    onClick={() => void step('reauth', () => poad.auth.reauthenticate(), t('account.codeSent'))}
                  >
                    {t('account.getCode')}
                  </PoadButton>
                </div>
              </form>
            </PoadCard>
          </div>
        </PoadTab>

        {/* MFA */}
        <PoadTab value="mfa" label={t('account.tabMfa')} icon="shield" count={factors.length || null}>
          <div className="stack">
            <PoadCard header={t('account.totp')}>
              <div className="form">
                <div className="row">
                  <span className="muted">{t('account.sessionLevel')}</span>
                  <PoadTag value={aal ?? '—'} severity={aal === 'aal2' ? 'success' : 'neutral'} size="sm" />
                </div>
                {factors.length ? (
                  <>
                    <ul className="list">
                      {factors.map((f) => (
                        <li key={f.id}>
                          <PoadIcon name="smartphone" size={18} />
                          <span className="grow">
                            {f.friendly_name || 'TOTP'} <span className="muted mono">{f.id.slice(0, 8)}</span>
                          </span>
                          <PoadTag
                            value={f.status === 'verified' ? t('account.active') : t('account.unverified')}
                            severity={f.status === 'verified' ? 'success' : 'warning'}
                            size="sm"
                          />
                          <PoadButton
                            variant="text"
                            severity="danger"
                            size="sm"
                            loading={busy === `factor-${f.id}`}
                            onClick={() => void step(`factor-${f.id}`, () => poad.auth.mfa.unenroll(f.id), t('account.factorRemoved'))}
                          >
                            <PoadIcon name="trash-2" size={16} /> {t('account.remove')}
                          </PoadButton>
                        </li>
                      ))}
                    </ul>
                    {aal !== 'aal2' && (
                      <PoadMessage severity="warning" variant="soft" size="sm">
                        {t('account.aal2Required')}
                      </PoadMessage>
                    )}
                  </>
                ) : (
                  <p className="muted" style={{ margin: 0 }}>
                    {t('account.noFactor')}
                  </p>
                )}
              </div>
            </PoadCard>

            <PoadCard header={t('account.addFactor')}>
              {enrollment ? (
                <form className="form" onSubmit={submit(confirmEnroll)}>
                  <div className="qr">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {qrUrl && <img src={qrUrl} alt={t('account.qrAlt')} />}
                    <div>
                      <p className="muted">{t('account.scan')}</p>
                      <p className="mono">{enrollment.totp.secret}</p>
                    </div>
                  </div>
                  <PoadField label={t('account.appCode')} required>
                    <PoadInput mono name="ecode" value={enrollCode} onChange={(e) => setEnrollCode(e.target.value)} inputMode="numeric" maxLength={6} autoComplete="one-time-code" />
                  </PoadField>
                  <div className="row">
                    <PoadButton type="submit" loading={busy === 'enroll'} disabled={enrollCode.length !== 6}>
                      {t('account.activate')}
                    </PoadButton>
                    <PoadButton type="button" variant="text" onClick={() => void cancelEnroll()}>
                      {t('common.cancel')}
                    </PoadButton>
                  </div>
                </form>
              ) : (
                <form className="form" onSubmit={submit(enroll)}>
                  <PoadField label={t('account.factorName')} optional optionalText={t('common.optional')}>
                    <PoadInput name="fname" value={factorName} onChange={(e) => setFactorName(e.target.value)} placeholder={t('account.factorPlaceholder')} />
                  </PoadField>
                  <PoadButton type="submit" loading={busy === 'enroll'}>
                    <PoadIcon name="qr-code" size={16} /> {t('account.generateQr')}
                  </PoadButton>
                </form>
              )}
            </PoadCard>
          </div>
        </PoadTab>

        {/* Identités */}
        <PoadTab value="identities" label={t('account.tabIdentities')} icon="link" count={identities.length || null}>
          <div className="stack">
            <PoadCard>
              <ul className="list">
                {identities.map((i) => (
                  <li key={i.identity_id}>
                    <PoadTag value={providerLabel(i.provider)} severity="info" size="sm" />
                    <span className="grow">{i.email || String(i.identity_data?.['email'] ?? '') || i.id}</span>
                    <span className="muted">{date(i.last_sign_in_at, 'short')}</span>
                    <PoadButton
                      variant="text"
                      severity="danger"
                      size="sm"
                      disabled={identities.length < 2}
                      loading={busy === `unlink-${i.identity_id}`}
                      onClick={() => void step(`unlink-${i.identity_id}`, () => poad.auth.unlinkIdentity(i.identity_id), t('account.identityRemoved'))}
                    >
                      <PoadIcon name="unlink" size={16} /> {t('account.remove')}
                    </PoadButton>
                  </li>
                ))}
                {!identities.length && <li className="muted">{t('account.noIdentity')}</li>}
              </ul>
            </PoadCard>
            {linkable.length > 0 && (
              <PoadCard header={t('account.linkProvider')}>
                <div className="row">
                  {linkable.map((p) => {
                    const logo = providerLogo(p);
                    return (
                      <PoadButton
                        key={p}
                        variant="outline"
                        loading={busy === `link-${p}`}
                        onClick={() => void step(`link-${p}`, () => poad.auth.linkIdentity({ provider: p, redirectTo: auth.redirect('/app/account') }))}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {logo ? <img className="logo" src={logo} alt="" /> : <PoadIcon name="link" size={16} />} {providerLabel(p)}
                      </PoadButton>
                    );
                  })}
                </div>
              </PoadCard>
            )}
          </div>
        </PoadTab>

        {/* Session */}
        <PoadTab value="session" label={t('account.tabSession')} icon="key-round">
          <div className="stack">
            <PoadCard header={t('account.signOutTitle')}>
              <div className="row">
                <PoadButton variant="outline" severity="danger" loading={busy === 'signout-local'} onClick={() => signOut('local')}>
                  {t('common.signOut')}
                </PoadButton>
                <PoadButton variant="outline" severity="danger" loading={busy === 'signout-others'} onClick={() => signOut('others')}>
                  {t('account.signOutOthers')}
                </PoadButton>
                <PoadButton variant="outline" severity="danger" loading={busy === 'signout-global'} onClick={() => signOut('global')}>
                  {t('account.signOutAll')}
                </PoadButton>
              </div>
            </PoadCard>
            <PoadCard header={t('account.openSessions')}>
              <ul className="list">
                {(openSessions ?? []).map((s) => (
                  <li key={s.id}>
                    <PoadIcon name={s.current ? 'check' : 'smartphone'} size={18} />
                    <span className="grow">
                      {device(s.user_agent, t('account.unknown'))}{' '}
                      <span className="muted">
                        · {s.ip || '—'} · {date(s.refreshed_at || s.created_at, 'short')}
                      </span>
                    </span>
                    {s.current && <PoadTag value={t('account.thisSession')} severity="success" size="sm" />}
                    <PoadTag value={s.aal} severity={s.aal === 'aal2' ? 'success' : 'neutral'} size="sm" />
                    <PoadButton variant="text" severity="danger" size="sm" loading={busy === `revoke-${s.id}`} onClick={() => void revokeSession(s)}>
                      <PoadIcon name="log-out" size={16} /> {t('account.close')}
                    </PoadButton>
                  </li>
                ))}
                {!openSessions?.length && <li className="muted">{openSessions ? t('account.noSession') : t('common.loading')}</li>}
              </ul>
              <div className="row" style={{ marginTop: 12 }}>
                <PoadButton variant="text" size="sm" loading={busy === 'sessions'} onClick={() => void loadSessions()}>
                  <PoadIcon name="refresh" size={16} /> {t('account.refresh')}
                </PoadButton>
              </div>
            </PoadCard>
          </div>
        </PoadTab>
      </PoadTabs>
    </section>
  );
}
