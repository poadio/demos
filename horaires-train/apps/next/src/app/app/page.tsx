import { PageTitle } from '@/components/shell/page-title';
import { Ready } from '@/core/guards';
import { titled } from '@/i18n/server';
import { Departures } from './departures';

export const generateMetadata = titled('title.departures');

/** Les départs et les arrivées d'une gare : /app?gare=87686006 */
export default function Page() {
  return (
    <>
      <PageTitle k="title.departures" />
      <Ready>
        <Departures />
      </Ready>
    </>
  );
}
