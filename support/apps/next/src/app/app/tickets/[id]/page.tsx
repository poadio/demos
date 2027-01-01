import { PageTitle } from '@/components/shell/page-title';
import { SignedIn } from '@/core/guards';
import { titled } from '@/i18n/server';
import { Support } from '../../support';

export const generateMetadata = titled('title.tickets');

/** Un ticket, ou une nouvelle demande : /app/tickets/:id */
export default function Page() {
  return (
    <>
      <PageTitle k="title.tickets" />
      <SignedIn>
        <Support />
      </SignedIn>
    </>
  );
}
