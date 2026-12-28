import { PageTitle } from '@/components/shell/page-title';
import { Ready } from '@/core/guards';
import { titled } from '@/i18n/server';
import { Train } from './train';

export const generateMetadata = titled('title.train');

/** Un train et ses arrêts : /app/trains/:numero */
export default function Page() {
  return (
    <>
      <PageTitle k="title.train" />
      <Ready>
        <Train />
      </Ready>
    </>
  );
}
