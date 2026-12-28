import { Component, inject } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { PoadToastComponent } from '@poadio/ui-angular';
import { log } from './core/log';
import { ThemeService } from './core/theme.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, PoadToastComponent],
  template: `
    <router-outlet />
    <poad-toast position="bottom-right" />
  `,
})
export class App {
  // Applique le thème choisi dès le démarrage
  private readonly theme = inject(ThemeService);

  constructor() {
    // Chaque changement de page dans le puits de logs (chemin sans query string : un lien e-mail y porte des jetons)
    inject(Router)
      .events.pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => log.debug(`page ${location.pathname}`, { event: 'navigation' }));
  }
}
