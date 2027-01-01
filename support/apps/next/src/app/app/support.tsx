'use client';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useReadable } from '@poadio/data/react';
import { PoadButton, PoadField, PoadIcon, PoadMessage, PoadSegmented, PoadTag } from '@poadio/ui-react';
import { auteur, categorie, creerTicket, deMoi, ecrire, FILTRES, liste, origine, ouvrir, quand, resoudre, sources, statut, stores, urgent, valider, voirTicket } from '@/core/stores';

type Ligne = Record<string, unknown>;
type Ton = 'info' | 'warning' | 'success' | 'neutral';

/** Un formulaire : l'action rend une erreur en clair, ou '' */
function Formulaire({ libelle, icone = 'mail', agir, autres, children }: { libelle: string; icone?: string; agir: (f: FormData) => Promise<string>; autres?: ReactNode; children: ReactNode }) {
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const soumettre = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setEnvoi(true);
    const texte = await agir(new FormData(form));
    setEnvoi(false);
    setErreur(texte);
    if (!texte) form.reset();
  };
  return (
    <form onSubmit={(e) => void soumettre(e)}>
      {children}
      <div role="alert">{erreur && <PoadMessage severity="danger" variant="soft">{erreur}</PoadMessage>}</div>
      <div className="actions">
        <PoadButton type="submit" loading={envoi}><PoadIcon name={icone} size={16} /> {libelle}</PoadButton>
        {autres}
      </div>
    </form>
  );
}

function Etiquettes({ t, agent }: { t: Ligne; agent: boolean }) {
  const e = statut(t, agent);
  return (
    <>
      <PoadTag value={e.texte} severity={e.ton as Ton} size="sm" />
      {agent && urgent(t) && <PoadTag value="Urgent" severity="danger" size="sm" />}
    </>
  );
}

function Nouveau() {
  const router = useRouter();
  return (
    <div className="fil">
      <h2>Nouvelle demande</h2>
      <Formulaire libelle="Envoyer" agir={async (f) => {
        const r = await creerTicket(String(f.get('sujet')), String(f.get('message')));
        if (!r.erreur) router.push(`/app/tickets/${r.id}`);
        return r.erreur;
      }}>
        <PoadField label="Sujet"><input className="poad-input" name="sujet" required minLength={3} maxLength={120} placeholder="Ma batterie ne charge plus" /></PoadField>
        <PoadField label="Message"><textarea className="poad-input" name="message" required rows={4} maxLength={4000} placeholder="Dites-nous ce qui se passe, et depuis quand." /></PoadField>
      </Formulaire>
    </div>
  );
}

function Conversation({ id, agent }: { id: string; agent: boolean }) {
  const { rows, status } = useReadable(stores.tickets);
  const messages = useReadable(stores.messages).rows;
  const brouillon = useReadable(stores.brouillons).rows[0];
  const t = rows.find((l) => l['id'] === id);
  if (!t) return <div className="fil"><p className="lead">{status === 'ready' ? 'Ce ticket n’existe pas, ou n’est pas à vous.' : 'Chargement…'}</p></div>;
  const clore = agent && t['statut'] !== 'resolu' && <PoadButton type="button" variant="outline" onClick={() => void resoudre(id)}>Marquer résolu</PoadButton>;
  return (
    <div className="fil">
      <Link className="retour" href="/app">← Tous les tickets</Link>
      <header>
        <h2>{String(t['sujet'])}</h2>
        <div className="infos">{`N° ${String(t['numero'])}`}<Etiquettes t={t} agent={agent} />{agent && categorie(t) && <PoadTag value={categorie(t)} severity="neutral" size="sm" />}</div>
      </header>
      <ul className="bulles">
        {messages.map((m) => <li key={String(m['id'])} className={`bulle${deMoi(m, agent) ? ' moi' : ''}`}><small>{auteur(m, agent)}</small><p>{String(m['corps'])}</p></li>)}
      </ul>
      {agent && brouillon ? (
        <section key={String(brouillon['id'])} className="brouillon" aria-label="Réponse proposée">
          <header><h3>Réponse à relire</h3><PoadTag value={origine(brouillon)} severity={brouillon['origine'] === 'ia' ? 'info' : 'neutral'} size="sm" /></header>
          {sources(brouillon).length > 0 && <p className="sources">{`D’après : ${sources(brouillon).join(', ')}`}</p>}
          <Formulaire libelle="Valider et envoyer" icone="check" autres={clore} agir={async (f) => (await valider(String(brouillon['id']), String(f.get('texte')))).erreur}>
            <textarea className="poad-input" name="texte" required rows={7} maxLength={4000} defaultValue={String(brouillon['corps'])} aria-label="Réponse à relire" />
          </Formulaire>
        </section>
      ) : (
        <>
          {agent && t['statut'] === 'nouveau' && <p className="attente" role="status">Une réponse se prépare…</p>}
          <Formulaire libelle="Envoyer" agir={async (f) => (await ecrire(id, String(f.get('texte')), agent)).erreur}
            autres={clore}>
            <textarea className="poad-input" name="texte" required rows={4} maxLength={4000} aria-label="Votre message" placeholder={agent ? 'Écrire au client…' : 'Ajouter un message…'} />
          </Formulaire>
        </>
      )}
    </div>
  );
}

/** Les tickets à gauche, la conversation à droite : /app, /app/tickets/nouveau et /app/tickets/:id */
export function Support() {
  const { id = '' } = useParams<{ id?: string }>();
  const router = useRouter();
  const agent = useReadable(stores.agents).rows.length > 0;
  const { rows, status } = useReadable(stores.tickets);
  const [filtre, setFiltre] = useState('ouverts');
  const ouvert = useRef(false);
  useEffect(() => {
    if (!ouvert.current) ouvrir();
    ouvert.current = true;
  }, []);
  useEffect(() => voirTicket(id === 'nouveau' ? '' : id), [id]);
  const vus = liste(rows, filtre, agent);
  return (
    <section className={`page page-wide support${id ? ' ouvert' : ''}`}>
      <div className="colonne">
        <div className="tete">
          <PoadSegmented aria-label="Tickets montrés" value={filtre} options={FILTRES} onValueChange={(v) => setFiltre(String(v))} />
          {!agent && <PoadButton onClick={() => router.push('/app/tickets/nouveau')}><PoadIcon name="plus" size={16} /> Nouvelle demande</PoadButton>}
        </div>
        {vus.length ? (
          <ul className="tickets">
            {vus.map((t) => (
              <li key={String(t['id'])}>
                <Link className="ticket" href={`/app/tickets/${String(t['id'])}`} aria-current={t['id'] === id ? 'page' : undefined}>
                  <strong>{String(t['sujet'])}</strong>
                  <span className="ligne"><Etiquettes t={t} agent={agent} />{agent && categorie(t)}<time>{quand(t['maj_le'])}</time></span>
                </Link>
              </li>
            ))}
          </ul>
        ) : <p className="lead">{status === 'ready' ? (agent ? 'Rien à traiter.' : 'Aucune demande pour le moment.') : 'Chargement…'}</p>}
      </div>
      {id === 'nouveau' ? <Nouveau /> : id ? <Conversation key={id} id={id} agent={agent} /> : <div className="fil vide"><p className="lead">Choisissez un ticket pour lire la conversation.</p></div>}
    </section>
  );
}
