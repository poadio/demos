import { Component } from '@angular/core';
import { Decor, Marque } from './commun';

/** Affichée tant que POAD_URL et POAD_ANON_KEY manquent : comment brancher l'application sur poad */
@Component({
  selector: 'app-setup',
  imports: [Decor, Marque],
  template: `
    <main class="scene" data-theme="soleil">
      <app-decor />
      <header class="haut"><app-marque /></header>
      <div class="centre">
        <div class="carte" style="max-width: 640px; text-align: left">
          <h1 class="titre">Brancher l’application sur poad</h1>
          <p><code>POAD_URL</code> et <code>POAD_ANON_KEY</code> manquent : l’application ne connaît pas son projet poad.</p>
          <p>En local : <code>poad init</code> puis <code>poad start</code> à la racine du projet.</p>
          <p>Sinon : renseignez ces deux variables dans <code>.env.local</code> (voir <code>.env.example</code>).</p>
        </div>
      </div>
    </main>
  `,
})
export class Setup {}
