import { Component, DestroyRef, effect, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { PoadComboComponent, PoadFieldComponent, PoadSegmentedComponent, PoadTableComponent } from '@poadio/ui-angular';
import { choisirGare, COLONNES, retirerLesPartis, stores } from '../../core/stores';
import { Source } from '../../layout/source';

/** Options de la route (titre, accès), lues par le générateur de routes */
export const route = { title: 'Départs et arrivées' };

/** Les départs et les arrivées d'une gare : /app?gare=87686006 */
@Component({
  selector: 'app-departures',
  imports: [PoadComboComponent, PoadFieldComponent, PoadSegmentedComponent, PoadTableComponent, Source],
  template: `
    <section class="page page-wide">
      <div class="barre">
        <poad-field plain class="gare" [store]="stores.choix" field="gare">
          <poad-combo dropdown ariaLabel="Gare" placeholder="Chercher une gare…" />
        </poad-field>
        <poad-segmented [(value)]="sens" [options]="choixDuSens" ariaLabel="Sens" />
      </div>
      @if (sens() === 'departs') {
        <poad-table class="cliquable" [store]="stores.departs" [fields]="colonnes.departs" hoverable [emptyMessage]="vide" (rowClick)="ouvrir($event.row)" />
      } @else {
        <poad-table class="cliquable" [store]="stores.arrivees" [fields]="colonnes.arrivees" hoverable [emptyMessage]="vide" (rowClick)="ouvrir($event.row)" />
      }
      <app-source />
    </section>
  `,
})
export default class DeparturesPage {
  /** ?gare= de l'adresse */
  readonly gare = input<string>();
  protected readonly stores = stores;
  protected readonly colonnes = COLONNES;
  protected readonly vide = 'Aucun train annoncé dans cette gare pour le moment.';
  protected readonly choixDuSens = [
    { value: 'departs', label: 'Départs' },
    { value: 'arrivees', label: 'Arrivées' },
  ];
  protected readonly sens = signal<unknown>('departs');
  private readonly router = inject(Router);

  constructor() {
    effect(() => choisirGare(this.gare()));
    inject(DestroyRef).onDestroy(retirerLesPartis());
  }

  protected ouvrir(train: unknown): void {
    void this.router.navigate(['/app/trains', (train as Record<string, unknown>)['numero']]);
  }
}
