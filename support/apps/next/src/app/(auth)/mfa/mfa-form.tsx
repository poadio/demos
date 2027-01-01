'use client';
import { useState, type FormEvent } from 'react';
import { PoadButton, PoadCard, PoadField, PoadInput, PoadSelect } from '@poadio/ui-react';
import { useAuth } from '@/core/auth';
import { useT } from '@/i18n/client';

export function MfaForm() {
  const auth = useAuth();
  const t = useT();
  const factors = (auth.user?.factors ?? [])
    .filter((f) => f.status === 'verified')
    .map((f) => ({ id: f.id, label: f.friendly_name || `TOTP ${f.id.slice(0, 8)}` }));
  const [factorId, setFactorId] = useState<string | null>(factors[0]?.id ?? null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    const id = factorId || factors[0]?.id;
    if (!id || !auth.poad) return;
    setBusy(true);
    await auth.run(() => auth.poad!.auth.mfa.challengeAndVerify({ factorId: id, code }));
    setBusy(false);
    setCode('');
  };

  return (
    <section className="auth">
      <div className="auth-head">
        <h1>{t('title.mfa')}</h1>
        <p className="lead">{t('mfa.lead')}</p>
      </div>
      <PoadCard>
        <form className="form" onSubmit={verify}>
          {factors.length > 1 && (
            <PoadField plain label={t('mfa.factor')}>
              <PoadSelect options={factors} optionLabel="label" optionValue="id" value={factorId} onChange={(v) => setFactorId(v as string | null)} />
            </PoadField>
          )}
          <PoadField label={t('common.code')} required>
            <PoadInput mono name="code" value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" maxLength={6} required autoFocus />
          </PoadField>
          <div className="row">
            <PoadButton type="submit" loading={busy} disabled={code.length !== 6}>
              {t('mfa.verify')}
            </PoadButton>
            <PoadButton type="button" variant="text" onClick={auth.signOut}>
              {t('common.signOut')}
            </PoadButton>
          </div>
        </form>
      </PoadCard>
    </section>
  );
}
