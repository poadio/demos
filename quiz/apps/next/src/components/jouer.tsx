'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { useReadable } from '@poadio/data/react';
import { PoadButton } from '@poadio/ui-react';
import { alerte, annonce, AVATARS, consigne, etiquette, FORMES, jouer, joueurGarde, lirePartie, repondre, stores, tuile } from '@/core/stores';
import { Decor, Forme } from './commun';

/** Le téléphone d'un joueur : son pseudo, puis quatre formes à toucher */
export function Jouer({ code }: { code: string }) {
  // Rechargée en pleine partie, la page reprend son joueur
  const [entre, setEntre] = useState(() => joueurGarde(code));
  const [profil, setProfil] = useState(() => entre ?? { pseudo: '', avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)]! });
  useEffect(() => (entre ? jouer(code, entre.pseudo, entre.avatar) : undefined), [code, entre]);
  const p = lirePartie(useReadable(stores.partie).value);
  const moi = useReadable(stores.moi).value!;
  const dedans = entre !== null && moi.id !== '';
  const a = annonce(p, moi.id, profil.pseudo);
  const entrer = (e: FormEvent) => {
    e.preventDefault();
    setEntre({ ...profil, pseudo: profil.pseudo.trim() });
  };
  return (
    <main className={`scene telephone ${dedans ? a.ton : ''}`} data-theme={p.quiz?.theme}>
      <Decor />
      {alerte(p, moi) && <p className="alerte" role="status">{alerte(p, moi)}</p>}
      {!dedans ? (
        <div className="centre">
          <form className="carte inscription" onSubmit={entrer}>
            <div><h1 className="titre">Qui joue ?</h1><p className="discret">Partie {code}</p></div>
            {moi.refus && <p role="alert">{moi.refus}</p>}
            <label>Pseudo<input className="poad-input" value={profil.pseudo} onChange={(e) => setProfil({ ...profil, pseudo: e.target.value })} maxLength={14} autoComplete="nickname" required /></label>
            <div className="avatars" role="group" aria-label="Avatar">
              {AVATARS.map((v) => <PoadButton key={v} type="button" pressed={v === profil.avatar} aria-label={`Avatar ${v}`} onClick={() => setProfil({ ...profil, avatar: v })}>{v}</PoadButton>)}
            </div>
            <div className="action"><PoadButton type="submit">Entrer</PoadButton></div>
          </form>
        </div>
      ) : p.phase === 'question' ? (
        <>
          <header className="haut"><span className="pastille">{etiquette(p)}</span><Secondes /></header>
          <h1 className="titre consigne">{p.question?.texte}</h1>
          <div className="tuiles jouables">
            {p.question?.choix.map((c, i) => <div key={i} className={tuile(i, moi.choix)}><PoadButton disabled={moi.choix >= 0} aria-label={`${c}, ${FORMES[i]}`} onClick={() => repondre(i)}><Forme n={i} />{c}</PoadButton></div>)}
          </div>
          <p className="consigne-jeu" role="status">{consigne(moi.choix)}</p>
        </>
      ) : (
        <div key={`${p.phase}|${p.numero}`} className="centre" role="status">
          {a.rond && <span className="portrait" aria-hidden="true">{profil.avatar}</span>}
          {a.haut && <p className="pastille">{a.haut}</p>}
          <h1 className="enonce petit">{a.titre}</h1>
          {a.detail && <p className="texte">{a.detail}</p>}
          {a.rang && <p className="pastille">{a.rang}</p>}
          {a.jauge && <div className="jauge" aria-hidden="true"><i /></div>}
        </div>
      )}
    </main>
  );
}

function Secondes() {
  return <span className="pastille" role="timer">{useReadable(stores.chrono).value?.secondes} s</span>;
}
