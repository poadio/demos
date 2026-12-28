'use client';
import { useRouter } from 'next/navigation';
import { PoadTable } from '@poadio/ui-react';
import { Source } from '@/components/source';
import { COLONNES, stores } from '@/core/stores';

export function MyTrains() {
  const router = useRouter();
  return (
    <section className="page page-wide">
      <p className="lead">Vos trains, avec leur retard en direct. Pour en ajouter un, ouvrez-le depuis une gare et cliquez sur « Suivre ce train ».</p>
      <PoadTable
        className="cliquable"
        store={stores.mesTrains}
        fields={COLONNES.mesTrains}
        hoverable
        emptyMessage="Vous ne suivez aucun train."
        onRowClick={({ row }) => router.push(`/app/trains/${String((row as Record<string, unknown>)['numero'])}`)}
      />
      <Source />
    </section>
  );
}
