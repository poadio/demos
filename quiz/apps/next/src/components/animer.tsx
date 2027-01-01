'use client';
import { useEffect, type CSSProperties } from 'react';
import { useReadable } from '@poadio/data/react';
import { PoadButton, PoadQrCode } from '@poadio/ui-react';
import { adresse, animateurJoue, animer, avancement, avecRobots, barres, consigne, COUPURE, effectif, etiquette, inviterRobots, lancer, marches, points, repere, repondre, stores, suivant, tuile, vueAnimateur, type Partie } from '@/core/stores';
import { Confettis, Decor, Forme, Marque } from './commun';

const accueil = () => location.assign('/');

/** Le grand écran : salle d'attente, questions, réponses, classement, podium */
export function Animer({ code, quiz }: { code: string; quiz: string }) {
  useEffect(() => animer(code, quiz), [code, quiz]);
  const moi = useReadable(stores.moi).value;
  const p = vueAnimateur(useReadable(stores.partie).value, moi?.id ?? '');
  const nuit = p.phase === 'question' || p.phase === 'reponse';
  return (
    <main className={nuit ? 'scene nuit' : 'scene'} data-theme={p.quiz?.theme}>
      <Decor />
      <header className="haut">
        {p.quiz ? <span className="marque"><span className="emoji" aria-hidden="true">{p.quiz.emoji}</span>{p.quiz.titre}</span> : <Marque />}
        {p.numero > 0 && p.phase !== 'podium' && <span className="pastille">{etiquette(p)}</span>}
        {p.numero > 0 && <span className="pastille">Code {code}</span>}
      </header>
      {moi?.coupe && <p className="alerte" role="status">{COUPURE}</p>}
      <Etape key={`${p.phase}|${p.numero}`} p={p} code={code} refus={moi?.refus ?? ''} choix={moi?.choix ?? -1} />
    </main>
  );
}

function Etape({ p, code, refus, choix }: { p: Partie; code: string; refus: string; choix: number }) {
  switch (p.phase) {
    case 'attente':
      return (
        <div className="centre">
          <h1 className="enonce petit">{refus || 'Ouverture de la partie…'}</h1>
          {refus && <div className="action"><PoadButton onClick={accueil}>Retour à l’accueil</PoadButton></div>}
        </div>
      );
    case 'salle':
      return (
        <div className="salle">
          <div className="carte invitation">
            <PoadQrCode value={adresse(code)} aria-label={`Rejoindre la partie ${code}`} />
            <p>ou tapez le code</p>
            <p className="code">{`${code.slice(0, 3)} ${code.slice(3)}`}</p>
            <p className="discret">{adresse(code).replace(/^https?:\/\//, '')}</p>
          </div>
          <div className="attente">
            <h1 className="enonce">Sortez vos téléphones</h1>
            <p className="texte" role="status">{effectif(p)}</p>
            <ul className="joueurs">
              {p.joueurs.map((j) => <li key={j.id}><span className="rond" aria-hidden="true">{j.avatar}</span>{j.pseudo}</li>)}
            </ul>
            <div className="action">
              <PoadButton onClick={lancer}>Commencer</PoadButton>
              {!avecRobots(p) && <PoadButton variant="outline" onClick={inviterRobots}>Ajouter des robots</PoadButton>}
            </div>
          </div>
        </div>
      );
    case 'lecture':
      return <div className="centre"><h1 className="enonce">{p.question?.texte}</h1><div className="jauge" aria-hidden="true"><i /></div></div>;
    case 'question':
      return (
        <div className="centre">
          <h1 className="enonce petit">{p.question?.texte}</h1>
          <Chrono />
          <p className="texte">{avancement(p)}</p>
          <div className="tuiles">
            {p.question?.choix.map((c, i) => (
              <div key={i} className={tuile(i, choix)}>
                <PoadButton disabled={choix >= 0} onClick={() => repondre(i)}><Forme n={i} />{c}</PoadButton>
              </div>
            ))}
          </div>
          <p className="consigne-jeu" role="status">{consigne(choix, animateurJoue(p))}</p>
          <div className="action"><PoadButton variant="outline" onClick={suivant}>Voir la réponse</PoadButton></div>
        </div>
      );
    case 'reponse':
      return (
        <div className="centre">
          <h1 className="enonce petit">{p.question?.texte}</h1>
          <div className="tuiles">
            {p.question?.choix.map((c, i) => (
              <div key={i} className={`tuile t${i} ${i === p.bonne ? 'bonne' : 'fausse'}`}>
                <i className="barre" style={{ width: `${barres(p)[i]}%` }} /><Forme n={i} /><span>{c}{repere(i, p, choix)}</span><b>{p.repartition?.[i]}</b>
              </div>
            ))}
          </div>
          <div className="pied">
            <p className="texte">{p.anecdote}</p>
            <div className="action"><PoadButton onClick={suivant}>{p.numero < p.total ? 'Classement' : 'Podium'}</PoadButton></div>
          </div>
        </div>
      );
    case 'classement':
      return (
        <div className="centre">
          <h1 className="enonce petit">Classement</h1>
          <ol className="classement">
            {p.joueurs.slice(0, 5).map((j, i) => (
              <li key={j.id}><span>{i + 1}</span><span className="rond" aria-hidden="true">{j.avatar}</span><span className="nom">{j.pseudo}</span><span className="gain">{j.gain ? `+ ${j.gain}` : ''}</span><span className="total">{points(j.points)}</span></li>
            ))}
          </ol>
          <div className="action"><PoadButton onClick={suivant}>Question suivante</PoadButton></div>
        </div>
      );
    case 'podium':
      return (
        <div className="centre">
          <Confettis />
          <h1 className="enonce petit">Bravo {p.joueurs[0]?.pseudo} !</h1>
          <ol className="marches">
            {marches(p).map((j) => (
              <li key={j.id} className={`rang${j.rang}`}><span className="avatar" aria-hidden="true">{j.avatar}</span><span className="nom">{j.pseudo}</span><div className="bloc">{j.rang}<small>{points(j.points)}</small></div></li>
            ))}
          </ol>
          <div className="action"><PoadButton onClick={accueil}>Nouvelle partie</PoadButton></div>
        </div>
      );
  }
}

function Chrono() {
  const { secondes, part } = useReadable(stores.chrono).value ?? { secondes: 0, part: 0 };
  return <div className={secondes <= 5 ? 'chrono presse' : 'chrono'} role="timer" aria-label="Temps restant" style={{ '--part': part } as CSSProperties}>{secondes}</div>;
}
