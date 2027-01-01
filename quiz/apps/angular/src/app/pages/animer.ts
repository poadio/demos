import { Component, computed, effect, inject, input, untracked } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { readableSignal } from '@poadio/data/angular';
import { PoadButtonComponent, PoadQrCodeComponent } from '@poadio/ui-angular';
import { adresse, animateurJoue, animer, avancement, avecRobots, barres, CONFETTIS, consigne, COUPURE, effectif, etiquette, inviterRobots, lancer, marches, points, repere, repondre, stores, suivant, tuile, vueAnimateur } from '../core/stores';
import { Decor, Forme, Marque } from './commun';

/** Le grand écran : salle d'attente, questions, réponses, classement, podium */
@Component({
  selector: 'app-animer',
  imports: [PoadButtonComponent, PoadQrCodeComponent, Decor, Forme, Marque],
  template: `
    @let e = p();
    <main class="scene" [class.nuit]="e.phase === 'question' || e.phase === 'reponse'" [attr.data-theme]="e.quiz?.theme">
      <app-decor />
      <header class="haut">
        @if (e.quiz) { <span class="marque"><span class="emoji" aria-hidden="true">{{ e.quiz.emoji }}</span>{{ e.quiz.titre }}</span> } @else { <app-marque /> }
        @if (e.numero && e.phase !== 'podium') { <span class="pastille">{{ etiquette(e) }}</span> }
        @if (e.numero) { <span class="pastille">Code {{ code() }}</span> }
      </header>
      @if (moi().value?.coupe) { <p class="alerte" role="status">{{ COUPURE }}</p> }

      @switch (e.phase) {
        @case ('attente') {
          <div class="centre">
            <h1 class="enonce petit">{{ moi().value?.refus || 'Ouverture de la partie…' }}</h1>
            @if (moi().value?.refus) { <div class="action"><button poadButton (click)="accueil()">Retour à l’accueil</button></div> }
          </div>
        }
        @case ('salle') {
          <div class="salle">
            <div class="carte invitation">
              <poad-qrcode [value]="adresse(code())" [ariaLabel]="'Rejoindre la partie ' + code()" />
              <p>ou tapez le code</p>
              <p class="code">{{ code().slice(0, 3) }} {{ code().slice(3) }}</p>
              <p class="discret">{{ lisible() }}</p>
            </div>
            <div class="attente">
              <h1 class="enonce">Sortez vos téléphones</h1>
              <p class="texte" role="status">{{ effectif(e) }}</p>
              <ul class="joueurs">
                @for (j of e.joueurs; track j.id) { <li><span class="rond" aria-hidden="true">{{ j.avatar }}</span>{{ j.pseudo }}</li> }
              </ul>
              <div class="action">
                <button poadButton (click)="lancer()">Commencer</button>
                @if (!avecRobots(e)) { <button poadButton variant="outline" (click)="inviterRobots()">Ajouter des robots</button> }
              </div>
            </div>
          </div>
        }
        @case ('lecture') {
          <div class="centre"><h1 class="enonce">{{ e.question?.texte }}</h1><div class="jauge" aria-hidden="true"><i></i></div></div>
        }
        @case ('question') {
          @let c = chrono().value!;
          <div class="centre">
            <h1 class="enonce petit">{{ e.question?.texte }}</h1>
            <div class="chrono" [class.presse]="c.secondes <= 5" role="timer" aria-label="Temps restant" [style.--part]="c.part">{{ c.secondes }}</div>
            <p class="texte">{{ avancement(e) }}</p>
            <div class="tuiles">
              @for (t of e.question?.choix; track $index) {
                <div [class]="tuile($index, choix())">
                  <button poadButton [disabled]="choix() >= 0" (click)="repondre($index)"><i forme [n]="$index"></i>{{ t }}</button>
                </div>
              }
            </div>
            <p class="consigne-jeu" role="status">{{ consigne(choix(), ici()) }}</p>
            <div class="action"><button poadButton variant="outline" (click)="suivant()">Voir la réponse</button></div>
          </div>
        }
        @case ('reponse') {
          <div class="centre">
            <h1 class="enonce petit">{{ e.question?.texte }}</h1>
            <div class="tuiles">
              @for (t of e.question?.choix; track $index) {
                <div [class]="'tuile t' + $index + ($index === e.bonne ? ' bonne' : ' fausse')">
                  <i class="barre" [style.width.%]="barres(e)[$index]"></i><i forme [n]="$index"></i><span>{{ t }}{{ repere($index, e, choix()) }}</span><b>{{ e.repartition?.[$index] }}</b>
                </div>
              }
            </div>
            <div class="pied">
              <p class="texte">{{ e.anecdote }}</p>
              <div class="action"><button poadButton (click)="suivant()">{{ e.numero < e.total ? 'Classement' : 'Podium' }}</button></div>
            </div>
          </div>
        }
        @case ('classement') {
          <div class="centre">
            <h1 class="enonce petit">Classement</h1>
            <ol class="classement">
              @for (j of e.joueurs.slice(0, 5); track j.id) {
                <li><span>{{ $index + 1 }}</span><span class="rond" aria-hidden="true">{{ j.avatar }}</span><span class="nom">{{ j.pseudo }}</span><span class="gain">{{ j.gain ? '+ ' + j.gain : '' }}</span><span class="total">{{ points(j.points) }}</span></li>
              }
            </ol>
            <div class="action"><button poadButton (click)="suivant()">Question suivante</button></div>
          </div>
        }
        @case ('podium') {
          <div class="centre">
            <div class="confettis" aria-hidden="true">
              @for (f of CONFETTIS; track $index) { <i [class]="'forme f' + f.forme" [style.left]="f.left" [style.animation-delay]="f.animationDelay" [style.animation-duration]="f.animationDuration"></i> }
            </div>
            <h1 class="enonce petit">Bravo {{ e.joueurs[0]?.pseudo }} !</h1>
            <ol class="marches">
              @for (j of marches(e); track j.id) {
                <li [class]="'rang' + j.rang"><span class="avatar" aria-hidden="true">{{ j.avatar }}</span><span class="nom">{{ j.pseudo }}</span><div class="bloc">{{ j.rang }}<small>{{ points(j.points) }}</small></div></li>
              }
            </ol>
            <div class="action"><button poadButton (click)="accueil()">Nouvelle partie</button></div>
          </div>
        }
      }
    </main>
  `,
})
export default class AnimerPage {
  /** /animer/482913?quiz=sciences */
  readonly code = input.required<string>();
  readonly quiz = input('');

  private readonly partie = readableSignal(stores.partie);
  protected readonly moi = readableSignal(stores.moi);
  protected readonly chrono = readableSignal(stores.chrono);
  protected readonly p = computed(() => vueAnimateur(this.partie().value, this.moi().value?.id ?? ''));
  protected readonly choix = computed(() => this.moi().value?.choix ?? -1);
  protected readonly ici = computed(() => animateurJoue(this.p()));
  protected readonly lisible = computed(() => adresse(this.code()).replace(/^https?:\/\//, ''));

  protected readonly COUPURE = COUPURE;
  protected readonly CONFETTIS = CONFETTIS;
  protected readonly adresse = adresse;
  protected readonly avancement = avancement;
  protected readonly avecRobots = avecRobots;
  protected readonly barres = barres;
  protected readonly effectif = effectif;
  protected readonly etiquette = etiquette;
  protected readonly inviterRobots = inviterRobots;
  protected readonly lancer = lancer;
  protected readonly marches = marches;
  protected readonly points = points;
  protected readonly consigne = consigne;
  protected readonly repere = repere;
  protected readonly repondre = repondre;
  protected readonly suivant = suivant;
  protected readonly tuile = tuile;

  constructor() {
    const title = inject(Title);
    effect((onCleanup) => {
      const code = this.code();
      const quiz = this.quiz() ?? '';
      title.setTitle(`Partie ${code}`);
      onCleanup(untracked(() => animer(code, quiz)));
    });
  }

  protected accueil(): void {
    location.assign('/');
  }
}
