import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { PoadMapComponent, PoadMapLayerComponent } from '@poadio/ui-angular';
import { COULEURS, LEGENDE, stores } from '../../core/stores';
import { Source } from '../../layout/source';

export const route = { title: 'Carte des retards' };

/** Les gares sur la carte, colorées selon le retard ; un clic ouvre la gare */
@Component({
  selector: 'app-station-map',
  imports: [PoadMapComponent, PoadMapLayerComponent, Source],
  template: `
    <section class="page page-wide">
      <ul class="legende">
        <li>Plus grand retard en gare :</li>
        @for (l of legende; track l.texte) {
          <li><i [style.background]="l.couleur"></i>{{ l.texte }}</li>
        }
      </ul>
      <div class="carte">
        <poad-map basemap="osm" height="560px" ariaLabel="Gares et retards" [center]="[2.4, 46.6]" [zoom]="5">
          <poad-map-layer id="gares" label="Gares" tooltip="nom" [store]="stores.carte" [style]="style" (featureClick)="ouvrir($event.properties['code'])" />
        </poad-map>
      </div>
      <app-source />
    </section>
  `,
})
export default class MapPage {
  protected readonly stores = stores;
  protected readonly legende = LEGENDE;
  protected readonly style = { color: { field: 'etat', categories: COULEURS }, radius: 5 };
  private readonly router = inject(Router);

  protected ouvrir(gare: unknown): void {
    void this.router.navigate(['/app'], { queryParams: { gare } });
  }
}
