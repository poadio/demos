'use client';
import { useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { PoadButton, PoadCard, PoadDivider, PoadField, PoadIcon, PoadInput, PoadMessage, PoadPassword, PoadTab, PoadTabs } from '@poadio/ui-react';
import type { Result } from '@poadio/client-js';
import { Brand } from '@/components/brand';
import { Captcha, type CaptchaHandle } from '@/components/captcha';
import { Rich } from '@/components/rich';
import { useAuth } from '@/core/auth';
import { providerLabel, providerLogo } from '@/core/providers';
import { useT } from '@/i18n/client';
import type { MessageKey } from '@/i18n';

type Sent = { email: string; type: 'signup' | 'email' | 'recovery' };

/** Le formulaire ne recharge jamais la page */
const submit = (fn: () => unknown) => (e: FormEvent) => {
  e.preventDefault();
  void fn();
};

export function LoginForm() {
  const auth = useAuth();
  const t = useT();
  const poad = auth.poad!;
  const [tab, setTab] = useState('password');
  const [busy, setBusy] = useState(false);
  /** Fournisseur (ou « anonymous ») en cours, pour l'indicateur du bon bouton */
  const [pending, setPending] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  /** Adresse à laquelle un code vient d'être envoyé, et pour quoi */
  const [sent, setSent] = useState<Sent | null>(null);

  /** CAPTCHA exigé par le service (/settings) */
  const c = auth.settings?.captcha;
  const captcha = c && c.site_key ? { provider: c.provider, siteKey: c.site_key } : null;
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const widget = useRef<CaptchaHandle>(null);
  /** Envoi impossible tant que le CAPTCHA exigé n'est pas résolu */
  const blocked = Boolean(captcha) && !captchaToken;
  const token = captchaToken ?? undefined;

  async function call<T>(fn: () => Promise<Result<T>>, success?: string): Promise<T | null> {
    setBusy(true);
    try {
      return await auth.run(fn, success);
    } finally {
      setBusy(false);
      // Un jeton CAPTCHA ne sert qu'une fois
      widget.current?.reset();
    }
  }

  const signIn = () => call(() => poad.auth.signInWithPassword({ email, password, captchaToken: token }));

  const signUp = async () => {
    const data = await call(() =>
      poad.auth.signUp({ email, password, data: name ? { name } : {}, redirectTo: auth.redirect('/app'), captchaToken: token }),
    );
    if (data && !data.session) setSent({ email, type: 'signup' });
  };

  const sendLink = async () => {
    const data = await call(() => poad.auth.signInWithOtp({ email, redirectTo: auth.redirect('/app'), captchaToken: token }), t('login.emailSent'));
    if (data) setSent({ email, type: 'email' });
  };

  const sendRecovery = async () => {
    const data = await call(
      () => poad.auth.resetPasswordForEmail(email, { redirectTo: auth.redirect('/reset'), captchaToken: token }),
      t('login.recoverySent'),
    );
    if (data) setSent({ email, type: 'recovery' });
  };

  const verify = async () => {
    if (!sent) return;
    const ok = await call(() => poad.auth.verifyOtp({ email: sent.email, token: code, type: sent.type }));
    if (ok) {
      setSent(null);
      setCode('');
    }
  };

  const resend = async () => {
    if (sent?.type !== 'signup') return;
    await call(() => poad.auth.resend({ type: 'signup', email: sent.email, redirectTo: auth.redirect('/app'), captchaToken: token }), t('login.resent'));
  };

  const oauth = async (provider: string) => {
    // La page part chez le fournisseur : l'indicateur reste jusqu'au départ
    setPending(provider);
    await call(() => poad.auth.signInWithOAuth({ provider, redirectTo: auth.redirect('/app') }));
  };

  const anonymous = async () => {
    setPending('anonymous');
    await call(() => poad.auth.signInAnonymously({ captchaToken: token }));
    setPending(null);
  };

  const changeTab = (value: unknown) => {
    setTab(String(value));
    setSent(null);
    setCode('');
  };

  const codeForm = (label: MessageKey, canResend = false) => (
    <form className="form" onSubmit={submit(verify)}>
      <PoadMessage severity="info" variant="soft" size="sm">
        {t('login.sentTo', { email: sent?.email ?? '' })}{' '}
        {auth.config?.mail && (
          <a href={auth.config.mail} target="_blank" rel="noopener">
            {t('login.openMailbox')}
          </a>
        )}
      </PoadMessage>
      <PoadField label={t(label)} required>
        <PoadInput mono name="code" value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" maxLength={6} required />
      </PoadField>
      <div className="row">
        <PoadButton type="submit" loading={busy} disabled={code.length !== 6}>
          {t('login.validate')}
        </PoadButton>
        {canResend && (
          <PoadButton type="button" variant="text" onClick={() => void resend()}>
            {t('login.resend')}
          </PoadButton>
        )}
        <PoadButton type="button" variant="text" onClick={() => setSent(null)}>
          {t('login.changeEmail')}
        </PoadButton>
      </div>
    </form>
  );

  const emailField = (autoComplete: string) => (
    <PoadField label={t('common.email')} required>
      <PoadInput type="email" name="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete={autoComplete} required />
    </PoadField>
  );

  return (
    <section className="auth">
      <div className="auth-head">
        <Link href="/">
          <Brand size={32} />
        </Link>
        <h1>{t('login.title')}</h1>
<p className="essai">En local, entrez avec <b>lea@support.test</b> (cliente) ou <b>sam@support.test</b> (équipe), mot de passe <b>support-demo</b>.</p>
      </div>

      <PoadCard>
        <PoadTabs value={tab} onValueChange={changeTab} variant="line" stretch scrollable>
          <PoadTab value="password" label={t('login.tabPassword')}>
            <form className="form" onSubmit={submit(signIn)}>
              {emailField('username')}
              <PoadField plain label={t('common.password')} required>
                <PoadPassword name="password" value={password} onValueChange={setPassword} toggleMask autoComplete="current-password" />
              </PoadField>
              <div className="row">
                <PoadButton type="submit" loading={busy} disabled={!email || !password || blocked}>
                  <PoadIcon name="log-in" size={16} /> {t('common.signIn')}
                </PoadButton>
                <PoadButton type="button" variant="text" onClick={() => changeTab('recovery')}>
                  {t('login.forgot')}
                </PoadButton>
              </div>
            </form>
          </PoadTab>

          <PoadTab value="signup" label={t('login.tabSignup')}>
            {sent?.type === 'signup' ? (
              codeForm('login.codeSignup', true)
            ) : (
              <form className="form" onSubmit={submit(signUp)}>
                <PoadField label={t('common.name')} optional optionalText={t('common.optional')}>
                  <PoadInput name="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
                </PoadField>
                {emailField('email')}
                <PoadField plain label={t('common.password')} required hint={t('login.minLength')}>
                  <PoadPassword name="password" value={password} onValueChange={setPassword} toggleMask feedback autoComplete="new-password" />
                </PoadField>
                <PoadButton type="submit" loading={busy} disabled={!email || !password || blocked}>
                  <PoadIcon name="user-plus" size={16} /> {t('login.create')}
                </PoadButton>
              </form>
            )}
          </PoadTab>

          <PoadTab value="otp" label={t('login.tabOtp')}>
            {sent?.type === 'email' ? (
              codeForm('login.codeOtp')
            ) : (
              <form className="form" onSubmit={submit(sendLink)}>
                <p className="muted" style={{ margin: 0 }}>
                  {t('login.otpHelp')}
                </p>
                {emailField('email')}
                <PoadButton type="submit" loading={busy} disabled={!email || blocked}>
                  <PoadIcon name="mail" size={16} /> {t('login.send')}
                </PoadButton>
              </form>
            )}
          </PoadTab>

          <PoadTab value="recovery" label={t('login.tabRecovery')}>
            {sent?.type === 'recovery' ? (
              codeForm('login.codeRecovery')
            ) : (
              <form className="form" onSubmit={submit(sendRecovery)}>
                <p className="muted" style={{ margin: 0 }}>
                  {t('login.recoveryHelp')}
                </p>
                {emailField('email')}
                <PoadButton type="submit" loading={busy} disabled={!email || blocked}>
                  <PoadIcon name="key-round" size={16} /> {t('login.sendLink')}
                </PoadButton>
              </form>
            )}
          </PoadTab>
        </PoadTabs>
        {captcha && <Captcha ref={widget} provider={captcha.provider} siteKey={captcha.siteKey} onToken={setCaptchaToken} />}
      </PoadCard>

      {auth.settings && (
        <>
          <PoadDivider />
          <div className="providers">
            <span className="muted">{t('login.or')}</span>
            {auth.oauthProviders.map((p) => {
              const logo = providerLogo(p);
              return (
                <PoadButton key={p} variant="outline" block loading={pending === p} onClick={() => void oauth(p)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {logo ? <img className="provider-logo" src={logo} alt="" /> : <PoadIcon name="log-in" size={16} />}
                  {t('login.continueWith', { provider: providerLabel(p) })}
                </PoadButton>
              );
            })}
            {!auth.oauthProviders.length && (
              <span className="muted">
                <Rich text={t('login.noProvider')} />
              </span>
            )}
            {auth.settings.external?.['anonymous_users'] && (
              <PoadButton variant="text" severity="secondary" block onClick={() => void anonymous()} loading={busy && pending === 'anonymous'} disabled={blocked}>
                <PoadIcon name="user" size={16} /> {t('login.anonymous')}
              </PoadButton>
            )}
          </div>
        </>
      )}
    </section>
  );
}
