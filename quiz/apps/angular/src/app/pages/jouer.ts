import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { readableSignal } from '@poadio/data/angular';
import { PoadButtonComponent } from '@poadio/ui-angular';
import { alerte, annonce, AVATARS, consigne, etiquette, FORMES, jouer, joueurGarde, lirePartie, repondre, stores, tuile } from '../core/stores';
import { Decor, Forme } from './commun';

/** Le téléphone d'un joueur : son pseudo, puis quatre formes à toucher */
@Component({
  selector: 'app-jouer',
  imports: [PoadButtonComponent, Decor, Forme],
  template: `
    @let e = p();
    @let m = moi().value!;
    @let a = annonce();
    <main [class]="'scene telephone ' + (dedans() ? a.ton : '')" [attr.data-theme]="e.quiz?.theme">
      <app-decor />
      @if (souci()) { <p class="alerte" role="status">{{ souci() }}</p> }

      @if (!dedans()) {
        <div class="centre">
          <form class="carte inscription" (submit)="$event.preventDefault(); entrer()">
            <div><h1 class="titre">Qui joue ?</h1><p class="discret">Partie {{ code() }}</p></div>
            @if (m.refus) { <p role="alert">{{ m.refus }}</p> }
            <label>Pseudo<input #champ class="poad-input" [value]="pseudo()" (input)="pseudo.set(champ.value)" maxlength="14" autocomplete="nickname" required /></label>
            <div class="avatars" role="group" aria-label="Avatar">
              @for (v of AVATARS; track v) { <button poadButton type="button" [pressed]="v === avatar()" [attr.aria-label]="'Avatar ' + v" (click)="avatar.set(v)">{{ v }}</button> }
            </div>
            <div class="action"><button poadButton type="submit">Entrer</button></div>
          </form>
        </div>
      } @else if (e.phase === 'question') {
        <header class="haut"><span class="pastille">{{ etiquette(e) }}</span><span class="pastille" role="timer">{{ chrono().value?.secondes }} s</span></header>
        <h1 class="titre consigne">{{ e.question?.texte }}</h1>
        <div class="tuiles jouables">
          @for (t of e.question?.choix; track $index) {
            <div [class]="tuile($index, m.choix)"><button poadButton [disabled]="m.choix >= 0" [attr.aria-label]="t + ', ' + FORMES[$index]" (click)="repondre($index)"><i forme [n]="$index"></i>{{ t }}</button></div>
          }
        </div>
        <p class="consigne-jeu" role="status">{{ consigne(m.choix) }}</p>
      } @else {
        <div class="centre" role="status">
          @if (a.rond) { <span class="portrait" aria-hidden="true">{{ avatar() }}</span> }
          @if (a.haut) { <p class="pastille">{{ a.haut }}</p> }
          <h1 class="enonce petit">{{ a.titre }}</h1>
          @if (a.detail) { <p class="texte">{{ a.detail }}</p> }
          @if (a.rang) { <p class="pastille">{{ a.rang }}</p> }
          @if (a.jauge) { <div class="jauge" aria-hidden="true"><i></i></div> }
        </div>
      }
    </main>
  `,
})
export default class JouerPage {
  /** /jouer/482913 */
  readonly code = input.required<string>();
  protected readonly pseudo = signal('');
  protected readonly avatar = signal(AVATARS[Math.floor(Math.random() * AVATARS.length)]!);
  private readonly entre = signal<{ pseudo: string; avatar: string } | null>(null);

  private readonly partie = readableSignal(stores.partie);
  protected readonly moi = readableSignal(stores.moi);
  protected readonly chrono = readableSignal(stores.chrono);
  protected readonly p = computed(() => lirePartie(this.partie().value));
  protected readonly dedans = computed(() => this.entre() !== null && this.moi().value!.id !== '');
  protected readonly annonce = computed(() => annonce(this.p(), this.moi().value!.id, this.pseudo()));
  protected readonly souci = computed(() => alerte(this.p(), this.moi().value!));

  protected readonly AVATARS = AVATARS;
  protected readonly FORMES = FORMES;
  protected readonly etiquette = etiquette;
  protected readonly repondre = repondre;
  protected readonly consigne = consigne;
  protected readonly tuile = tuile;

  constructor() {
    const title = inject(Title);
    // Rechargée en pleine partie, la page reprend son joueur
    effect(() => {
      title.setTitle(`Jouer, partie ${this.code()}`);
      const garde = joueurGarde(this.code());
      if (!garde) return;
      this.pseudo.set(garde.pseudo);
      this.avatar.set(garde.avatar);
      this.entre.set(garde);
    });
    effect((onCleanup) => {
      const code = this.code();
      const j = this.entre();
      if (j) onCleanup(untracked(() => jouer(code, j.pseudo, j.avatar)));
    });
  }

  protected entrer(): void {
    this.entre.set({ pseudo: this.pseudo().trim(), avatar: this.avatar() });
  }
}
