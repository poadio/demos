import { PageTitle } from '@/components/shell/page-title';
import { SignedIn } from '@/core/guards';
import { titled } from '@/i18n/server';
import { Account } from './account';

export const generateMetadata = titled('title.account');

/** Profil, sécurité, MFA (TOTP), identités, sessions */
export default function AccountPage() {
  return (
    <>
      <PageTitle k="title.account" />
      <SignedIn>
        <Account />
      </SignedIn>
    </>
  );
}
