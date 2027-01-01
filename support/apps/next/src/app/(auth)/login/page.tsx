import { SignedOut } from '@/core/guards';
import { titled } from '@/i18n/server';
import { LoginForm } from './login-form';

export const generateMetadata = titled('title.login');

/** Connexion : mot de passe, inscription, lien magique, oubli, fournisseurs OAuth, sans compte */
export default function LoginPage() {
  return (
    <div className="screen">
      <SignedOut>
        <LoginForm />
      </SignedOut>
    </div>
  );
}
