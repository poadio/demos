import { SignedIn } from '@/core/guards';
import { titled } from '@/i18n/server';
import { ResetForm } from './reset-form';

export const generateMetadata = titled('title.reset');

/** Nouveau mot de passe, après le lien de réinitialisation */
export default function ResetPage() {
  return (
    <div className="screen">
      <SignedIn mfa={false}>
        <ResetForm />
      </SignedIn>
    </div>
  );
}
