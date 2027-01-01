'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useReadable } from '@poadio/data/react';
import { PoadButton, PoadOtp } from '@poadio/ui-react';
import { nouveauCode, pluriel, points, stores } from '@/core/stores';
import { Decor, Forme, Marque } from './commun';

/** Accueil : rejoindre une partie avec son code, en animer une, et les derniers podiums en direct */
export function Accueil() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const quiz = useReadable(stores.quiz).rows;
  const parties = useReadable(stores.parties).rows;
  const rejoindre = (c: string) => c.length === 6 && router.push(`/jouer/${c}`);
  return (
    <main>
      <section className="scene accueil" data-theme="soleil">
        <Decor />
        <header className="haut"><Marque /></header>
        <div className="ouverture">
          <div>
            <h1 className="geant">Toute la salle joue.</h1>
            <p className="texte">Une question sur le grand écran, quatre formes sur chaque téléphone. Les réponses et le classement arrivent en direct.</p>
          </div>
          <div className="carte">
            <h2 className="titre">Rejoindre une partie</h2>
            <p className="discret">Tapez le code affiché sur le grand écran.</p>
            <PoadOtp length={6} value={code} onValueChange={setCode} onComplete={rejoindre} aria-label="Code de la partie" />
            <div className="action"><PoadButton type="button" onClick={() => rejoindre(code)}>Rejoindre</PoadButton></div>
          </div>
        </div>
      </section>
      <section className="suite">
        <h2 className="titre">Animer un quiz</h2>
        <div className="grille">
          {quiz.map((q, i) => (
            <article key={q.id} className="quiz" data-theme={q.theme}>
              <Forme n={i % 4} />
              <span className="emoji" aria-hidden="true">{q.emoji}</span>
              <h3 className="titre">{q.titre}</h3>
              <p>{q.accroche}<br />{pluriel(q.questions, 'question')}</p>
              <div className="action">
                <PoadButton type="button" aria-label={`Animer ${q.titre}`} onClick={() => router.push(`/animer/${nouveauCode()}?quiz=${q.id}`)}>Animer</PoadButton>
              </div>
            </article>
          ))}
        </div>
        {parties.length > 0 && (
          <div className="suite-podiums">
            <h2 className="titre">Derniers podiums</h2>
            <ul className="podiums">
              {parties.map((p) => (
                <li key={p.id}>
                  <b>{quiz.find((q) => q.id === p.quiz_id)?.titre}</b>
                  {p.podium.map((j, i) => <span key={i}>{`${i + 1}. ${j.avatar} ${j.pseudo}, ${points(j.points)}`}</span>)}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </main>
  );
}
