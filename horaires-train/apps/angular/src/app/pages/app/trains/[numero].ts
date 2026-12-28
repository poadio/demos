import { Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { readableSignal } from '@poadio/data/angular';
import { PoadButtonComponent, PoadIconComponent, PoadTableComponent } from '@poadio/ui-angular';
import { AuthService } from '../../../core/auth.service';
import { COLONNES, etat, nePlusSuivre, stores, suivre, voirTrain } from '../../../core/stores';
import { Source } from '../../../layout/source';

export const route = { title: 'Un train' };

/** Un train et ses arrêts : /app/trains/:numero */
@Component({
  selector: 'app-train',
  imports: [RouterLink, PoadButtonComponent, PoadIconComponent, PoadTableComponent, Source],
  template: `
    <section class="page page-wide">
      @if (train(); as t) {
        <div>
          <h2 class="trajet">{{ t['provenance'] }} → {{ t['destination'] }}</h2>
          <p class="lead">{{ t['categorie'] }} {{ numero() }} · {{ etat(t) }}</p>
        </div>
      } @else {
        <p class="lead">{{ resume().status === 'ready' ? 'Le train ' + numero() + ' n’est pas annoncé en ce moment.' : 'Recherche du train…' }}</p>
      }
      <div class="barre">
        @if (!auth.session()) {
          <a poadButton variant="outline" routerLink="/login" [queryParams]="{ next: '/app/trains/' + numero() }"><poad-icon name="log-in" [size]="16" /> Se connecter pour suivre ce train</a>
        } @else if (suivi()) {
          <button poadButton type="button" variant="outline" (click)="nePlusSuivre(numero())"><poad-icon name="star-off" [size]="16" /> Ne plus suivre</button>
        } @else {
          <button poadButton type="button" (click)="suivre(numero())"><poad-icon name="star" [size]="16" /> Suivre ce train</button>
        }
      </div>
      <poad-table [store]="stores.arrets" [fields]="colonnes" />
      <app-source />
    </section>
  `,
})
export default class TrainPage {
  readonly numero = input.required<string>();
  protected readonly auth = inject(AuthService);
  protected readonly stores = stores;
  protected readonly colonnes = COLONNES.arrets;
  protected readonly etat = etat;
  protected readonly suivre = suivre;
  protected readonly nePlusSuivre = nePlusSuivre;
  protected readonly resume = readableSignal(stores.train);
  protected readonly train = computed(() => this.resume().rows[0]);
  private readonly suivis = readableSignal(stores.suivis);
  protected readonly suivi = computed(() => this.suivis().rows.some((l) => l['numero'] === this.numero()));

  constructor() {
    effect(() => voirTrain(this.numero()));
    effect(() => {
      if (this.auth.session()) void stores.suivis.load();
    });
  }
}
