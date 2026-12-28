import { PageTitle } from '@/components/shell/page-title';
import { Ready } from '@/core/guards';
import { titled } from '@/i18n/server';
import { StationMap } from './station-map';

export const generateMetadata = titled('title.map');

/** Les gares sur la carte, colorées selon le retard */
export default function Page() {
  return (
    <>
      <PageTitle k="title.map" />
      <Ready>
        <StationMap />
      </Ready>
    </>
  );
}
