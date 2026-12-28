import { PageTitle } from '@/components/shell/page-title';
import { SignedIn } from '@/core/guards';
import { titled } from '@/i18n/server';
import { MyTrains } from './my-trains';

export const generateMetadata = titled('title.myTrains');

/** Les trains suivis : la base ne rend que ceux de l'utilisateur connecté */
export default function Page() {
  return (
    <>
      <PageTitle k="title.myTrains" />
      <SignedIn>
        <MyTrains />
      </SignedIn>
    </>
  );
}
