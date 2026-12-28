'use client';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { PoadCombo, PoadField, PoadSegmented, PoadTable } from '@poadio/ui-react';
import { Source } from '@/components/source';
import { choisirGare, COLONNES, retirerLesPartis, stores } from '@/core/stores';

const SENS = [
  { value: 'departs', label: 'Départs' },
  { value: 'arrivees', label: 'Arrivées' },
];

export function Departures() {
  const router = useRouter();
  const gare = useSearchParams().get('gare');
  const [sens, setSens] = useState('departs');
  useEffect(() => choisirGare(gare), [gare]);
  useEffect(() => retirerLesPartis(), []);

  return (
    <section className="page page-wide">
      <div className="barre">
        <PoadField plain className="gare" store={stores.choix} field="gare">
          <PoadCombo dropdown aria-label="Gare" placeholder="Chercher une gare…" />
        </PoadField>
        <PoadSegmented options={SENS} value={sens} onValueChange={(v) => setSens(String(v))} aria-label="Sens" />
      </div>
      <PoadTable
        key={sens}
        className="cliquable"
        store={sens === 'departs' ? stores.departs : stores.arrivees}
        fields={sens === 'departs' ? COLONNES.departs : COLONNES.arrivees}
        hoverable
        emptyMessage="Aucun train annoncé dans cette gare pour le moment."
        onRowClick={({ row }) => router.push(`/app/trains/${String((row as Record<string, unknown>)['numero'])}`)}
      />
      <Source />
    </section>
  );
}
