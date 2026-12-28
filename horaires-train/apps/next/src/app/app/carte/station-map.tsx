'use client';
import { useRouter } from 'next/navigation';
import { PoadMap, PoadMapLayer } from '@poadio/ui-react';
import { Source } from '@/components/source';
import { COULEURS, LEGENDE, stores } from '@/core/stores';

const CENTRE: [number, number] = [2.4, 46.6];
const STYLE = { color: { field: 'etat', categories: COULEURS }, radius: 5 };

export function StationMap() {
  const router = useRouter();
  return (
    <section className="page page-wide">
      <ul className="legende">
        <li>Plus grand retard en gare :</li>
        {LEGENDE.map((l) => (
          <li key={l.texte}>
            <i style={{ background: l.couleur }} />
            {l.texte}
          </li>
        ))}
      </ul>
      <div className="carte">
        <PoadMap basemap="osm" height="560px" aria-label="Gares et retards" center={CENTRE} zoom={5}>
          <PoadMapLayer id="gares" label="Gares" tooltip="nom" store={stores.carte} style={STYLE} onFeatureClick={(e) => router.push(`/app?gare=${String(e.properties['code'])}`)} />
        </PoadMap>
      </div>
      <Source />
    </section>
  );
}
