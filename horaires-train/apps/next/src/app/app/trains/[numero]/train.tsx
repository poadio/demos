'use client';
import { useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useReadable } from '@poadio/data/react';
import { PoadButton, PoadIcon, PoadTable } from '@poadio/ui-react';
import { LinkButton } from '@/components/link-button';
import { Source } from '@/components/source';
import { useAuth } from '@/core/auth';
import { COLONNES, etat, nePlusSuivre, stores, suivre, voirTrain } from '@/core/stores';

export function Train() {
  const { numero } = useParams<{ numero: string }>();
  const { session } = useAuth();
  const connecte = !!session;
  const { rows, status } = useReadable(stores.train);
  const suivi = useReadable(stores.suivis).rows.some((l) => l['numero'] === numero);
  const train = rows[0];
  useEffect(() => voirTrain(numero), [numero]);
  useEffect(() => {
    if (connecte) void stores.suivis.load();
  }, [connecte]);

  return (
    <section className="page page-wide">
      {train ? (
        <div>
          <h2 className="trajet">{`${String(train['provenance'])} → ${String(train['destination'])}`}</h2>
          <p className="lead">{`${String(train['categorie'])} ${numero} · ${etat(train)}`}</p>
        </div>
      ) : (
        <p className="lead">{status === 'ready' ? `Le train ${numero} n’est pas annoncé en ce moment.` : 'Recherche du train…'}</p>
      )}
      <div className="barre">
        {!connecte ? (
          <LinkButton variant="outline" href={`/login?next=${encodeURIComponent(`/app/trains/${numero}`)}`}>
            <PoadIcon name="log-in" size={16} /> Se connecter pour suivre ce train
          </LinkButton>
        ) : suivi ? (
          <PoadButton variant="outline" onClick={() => void nePlusSuivre(numero)}>
            <PoadIcon name="star-off" size={16} /> Ne plus suivre
          </PoadButton>
        ) : (
          <PoadButton onClick={() => void suivre(numero)}>
            <PoadIcon name="star" size={16} /> Suivre ce train
          </PoadButton>
        )}
      </div>
      <PoadTable store={stores.arrets} fields={COLONNES.arrets} />
      <Source />
    </section>
  );
}
