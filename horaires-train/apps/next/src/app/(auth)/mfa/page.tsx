import { SignedIn } from '@/core/guards';
import { titled } from '@/i18n/server';
import { MfaForm } from './mfa-form';

export const generateMetadata = titled('title.mfa');

/** Second facteur demandé après la connexion (aal1 → aal2) */
export default function MfaPage() {
  return (
    <div className="screen">
      <SignedIn mfa={false}>
        <MfaForm />
      </SignedIn>
    </div>
  );
}
