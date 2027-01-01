import { Decor, Marque } from './commun';

/** Affichée tant que POAD_URL et POAD_ANON_KEY manquent : comment brancher l'application sur poad */
export const Setup = () => (
  <main className="scene" data-theme="soleil">
    <Decor />
    <header className="haut"><Marque /></header>
    <div className="centre">
      <div className="carte" style={{ maxWidth: 640, textAlign: 'left' }}>
        <h1 className="titre">Brancher l’application sur poad</h1>
        <p><code>POAD_URL</code> et <code>POAD_ANON_KEY</code> manquent : l’application ne connaît pas son projet poad.</p>
        <p>En local : <code>poad init</code> puis <code>poad start</code> à la racine du projet.</p>
        <p>Sinon : renseignez ces deux variables dans <code>.env.local</code> (voir <code>.env.example</code>).</p>
      </div>
    </div>
  </main>
);
