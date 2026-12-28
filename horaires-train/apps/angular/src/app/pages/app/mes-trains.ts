import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { PoadTableComponent } from '@poadio/ui-angular';
import { COLONNES, stores } from '../../core/stores';
import { Source } from '../../layout/source';

export const route = { title: 'Mes trains', auth: true };

/** Les trains suivis : la base ne rend que ceux de l'utilisateur connecté */
@Component({
  selector: 'app-my-trains',
  imports: [PoadTableComponent, Source],
  template: `
    <section class="page page-wide">
      <p class="lead">Vos trains, avec leur retard en direct. Pour en ajouter un, ouvrez-le depuis une gare et cliquez sur « Suivre ce train ».</p>
      <poad-table class="cliquable" [store]="stores.mesTrains" [fields]="colonnes" hoverable emptyMessage="Vous ne suivez aucun train." (rowClick)="ouvrir($event.row)" />
      <app-source />
    </section>
  `,
})
export default class MyTrainsPage {
  protected readonly stores = stores;
  protected readonly colonnes = COLONNES.mesTrains;
  private readonly router = inject(Router);

  protected ouvrir(train: unknown): void {
    void this.router.navigate(['/app/trains', (train as Record<string, unknown>)['numero']]);
  }
}
