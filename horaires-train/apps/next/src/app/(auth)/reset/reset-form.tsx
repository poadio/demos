'use client';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { PoadButton, PoadCard, PoadField, PoadPassword } from '@poadio/ui-react';
import { HOME_SIGNED_IN, useAuth } from '@/core/auth';
import { useT } from '@/i18n/client';

export function ResetForm() {
  const auth = useAuth();
  const t = useT();
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const after = () => router.replace(auth.needsMfa ? '/mfa' : HOME_SIGNED_IN);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const user = await auth.run(() => auth.poad!.auth.updateUser({ password }), t('reset.changed'));
    setBusy(false);
    if (user) after();
  };

  return (
    <section className="auth">
      <div className="auth-head">
        <h1>{t('title.reset')}</h1>
        <p className="lead">{t('reset.lead', { email: auth.user?.email ?? '' })}</p>
      </div>
      <PoadCard>
        <form className="form" onSubmit={save}>
          <PoadField plain label={t('reset.new')} required>
            <PoadPassword name="password" value={password} onValueChange={setPassword} toggleMask feedback autoComplete="new-password" />
          </PoadField>
          <PoadField plain label={t('reset.confirm')} required error={confirm && confirm !== password ? t('reset.differ') : ''}>
            <PoadPassword name="confirm" value={confirm} onValueChange={setConfirm} autoComplete="new-password" />
          </PoadField>
          <div className="row">
            <PoadButton type="submit" loading={busy} disabled={!password || password !== confirm}>
              {t('common.save')}
            </PoadButton>
            <PoadButton type="button" variant="text" onClick={after}>
              {t('common.later')}
            </PoadButton>
          </div>
        </form>
      </PoadCard>
    </section>
  );
}
