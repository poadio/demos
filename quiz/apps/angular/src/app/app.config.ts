import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { UI_FR, provideUiI18n } from '@poadio/ui-angular';
import { routes } from './app.routes';
import { fileRoutes, routing } from './app.routes.gen';
import { Poad } from './core/poad';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Langue des composants (@poadio/ui-angular) : anglais par défaut, l'application est en français
    provideUiI18n({ locale: 'fr-FR', messages: UI_FR }),
    // Routes écrites à la main, ou générées depuis src/app/pages (scripts/routes.mjs)
    provideRouter(routing === 'files' ? fileRoutes : routes, withComponentInputBinding()),
    // Le client poad et les stores existent avant le premier écran
    provideAppInitializer(() => inject(Poad).connect()),
  ],
};
