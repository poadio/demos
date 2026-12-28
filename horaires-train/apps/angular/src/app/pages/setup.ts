import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PoadCardComponent, PoadMessageComponent } from '@poadio/ui-angular';
import { BrandComponent } from '../layout/brand';

/** Affichée tant que POAD_URL et POAD_ANON_KEY manquent : comment brancher l'application sur poad */
@Component({
  selector: 'app-setup',
  imports: [RouterLink, PoadCardComponent, PoadMessageComponent, BrandComponent],
  template: `
    <section class="page">
      <a routerLink="/" class="home"><app-brand [size]="32" /></a>
      <h1>Brancher l’application sur poad</h1>
      <poad-message severity="warning" variant="soft">
        <code>POAD_URL</code> et <code>POAD_ANON_KEY</code> manquent : l’application ne connaît pas son projet poad.
      </poad-message>
      <poad-card>
        <ol>
          <li>En local : <code>poad init</code> puis <code>poad start</code> dans ce dossier ; <code>bun start</code> lit alors <code>poad/config.toml</code> et <code>poad/secrets.toml</code>.</li>
          <li>Ou renseignez <code>POAD_URL</code> et <code>POAD_ANON_KEY</code> dans <code>.env.local</code> (voir <code>.env.example</code>).</li>
        </ol>
        <p class="muted">Avec l’image Docker, passez-les au conteneur :</p>
        <pre class="json">{{ sample }}</pre>
      </poad-card>
    </section>
  `,
  styles: `
    :host {
      display: block;
      padding: 48px 16px;
      background: var(--poad-bg);
      min-height: 100vh;
    }
    .page {
      max-width: 620px;
      margin: 0 auto;
    }
    .home {
      color: inherit;
      text-decoration: none;
    }
    ol {
      margin: 0 0 12px;
      padding-left: 20px;
      line-height: 1.8;
    }
  `,
})
export default class SetupPage {
  protected readonly sample = 'docker run -p 8080:80 \\\n  -e POAD_URL=https://mon-projet.example.com \\\n  -e POAD_ANON_KEY=eyJ… mon-app';
}
