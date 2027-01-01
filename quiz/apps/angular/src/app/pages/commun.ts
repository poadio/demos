import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Les quatre formes, derrière chaque scène */
@Component({
  selector: 'app-decor',
  host: { class: 'decor', 'aria-hidden': 'true' },
  template: `<i class="forme f0"></i><i class="forme f1"></i><i class="forme f2"></i><i class="forme f3"></i>`,
})
export class Decor {}

/** Une forme seule : <i forme [n]="2"></i> */
@Component({ selector: 'i[forme]', host: { '[class]': "'forme f' + n()", 'aria-hidden': 'true' }, template: '' })
export class Forme {
  readonly n = input.required<number>();
}

@Component({
  selector: 'app-marque',
  imports: [RouterLink],
  template: `<a class="marque" routerLink="/"><img src="/logo.svg" alt="" width="40" height="40" />Quiz en direct</a>`,
})
export class Marque {}
