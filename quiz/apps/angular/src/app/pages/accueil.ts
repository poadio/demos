import { Component, computed, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { readableSignal } from '@poadio/data/angular';
import { PoadButtonComponent, PoadOtpComponent } from '@poadio/ui-angular';
import { nouveauCode, pluriel, points, stores } from '../core/stores';
import { Decor, Forme, Marque } from './commun';

/** Accueil : rejoindre une partie avec son code, en animer une, et les derniers podiums en direct */
@Component({
  selector: 'app-accueil',
  imports: [PoadButtonComponent, PoadOtpComponent, Decor, Forme, Marque],
  template: `
    <main>
      <section class="scene accueil" data-theme="soleil">
        <app-decor />
        <header class="haut"><app-marque /></header>
        <div class="ouverture">
          <div>
            <h1 class="geant">Toute la salle joue.</h1>
            <p class="texte">Une question sur le grand écran, quatre formes sur chaque téléphone. Les réponses et le classement arrivent en direct.</p>
          </div>
          <div class="carte">
            <h2 class="titre">Rejoindre une partie</h2>
            <p class="discret">Tapez le code affiché sur le grand écran.</p>
            <poad-otp [length]="6" ariaLabel="Code de la partie" (changed)="code.set($event)" (complete)="rejoindre($event)" />
            <div class="action"><button poadButton type="button" (click)="rejoindre(code())">Rejoindre</button></div>
          </div>
        </div>
      </section>
      <section class="suite">
        <h2 class="titre">Animer un quiz</h2>
        <div class="grille">
          @for (q of quiz().rows; track q.id) {
            <article class="quiz" [attr.data-theme]="q.theme">
              <i forme [n]="$index % 4"></i>
              <span class="emoji" aria-hidden="true">{{ q.emoji }}</span>
              <h3 class="titre">{{ q.titre }}</h3>
              <p>{{ q.accroche }}<br />{{ pluriel(q.questions, 'question') }}</p>
              <div class="action"><button poadButton type="button" [attr.aria-label]="'Animer ' + q.titre" (click)="animer(q.id)">Animer</button></div>
            </article>
          }
        </div>
        @if (parties().rows.length) {
          <div class="suite-podiums">
            <h2 class="titre">Derniers podiums</h2>
            <ul class="podiums">
              @for (p of parties().rows; track p.id) {
                <li>
                  <b>{{ titres()[p.quiz_id] }}</b>
                  @for (j of p.podium; track $index) { <span>{{ $index + 1 }}. {{ j.avatar }} {{ j.pseudo }}, {{ points(j.points) }}</span> }
                </li>
              }
            </ul>
          </div>
        }
      </section>
    </main>
  `,
})
export default class AccueilPage {
  private readonly router = inject(Router);
  protected readonly code = signal('');
  protected readonly quiz = readableSignal(stores.quiz);
  protected readonly parties = readableSignal(stores.parties);
  protected readonly titres = computed(() => Object.fromEntries(this.quiz().rows.map((q) => [q.id, q.titre])));
  protected readonly pluriel = pluriel;
  protected readonly points = points;

  constructor() {
    inject(Title).setTitle('Quiz en direct');
  }

  protected rejoindre(code: string): void {
    if (code.length === 6) void this.router.navigate(['/jouer', code]);
  }

  protected animer(quiz: string): void {
    void this.router.navigate(['/animer', nouveauCode()], { queryParams: { quiz } });
  }
}
