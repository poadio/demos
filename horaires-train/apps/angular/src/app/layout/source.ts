import { Component } from '@angular/core';

/** D'où viennent les données */
@Component({
  selector: 'app-source',
  template: `<p class="source">Horaires et gares : SNCF, données ouvertes (licence ODbL). Mise à jour toutes les 30 secondes.</p>`,
})
export class Source {}
