import { Component, inject } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { log } from './core/log';
import { Poad } from './core/poad';
import { Setup } from './pages/setup';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Setup],
  template: `@if (poad.configured) { <router-outlet /> } @else { <app-setup /> }`,
})
export class App {
  protected readonly poad = inject(Poad);

  constructor() {
    // Chaque changement de page dans le puits de logs
    inject(Router)
      .events.pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => log.debug(`page ${location.pathname}`, { event: 'navigation' }));
  }
}
