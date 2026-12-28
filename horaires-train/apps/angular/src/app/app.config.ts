import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { ApplicationConfig, LOCALE_ID, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { fileRoutes, routing } from './app.routes.gen';
import { AuthService } from './core/auth.service';
import { UI_FR, provideUiI18n } from '@poadio/ui-angular';

// Dates et nombres en français (pipes date, number) : l'application est en français
registerLocaleData(localeFr);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Langue des composants (@poadio/ui-angular) : anglais par défaut, l'application est en français
    provideUiI18n({ locale: 'fr-FR', messages: UI_FR }),
    { provide: LOCALE_ID, useValue: 'fr-FR' },
    // Routes écrites à la main, ou générées depuis src/app/pages (scripts/routes.mjs)
    provideRouter(routing === 'files' ? fileRoutes : routes, withComponentInputBinding()),
    // La session (et un éventuel retour de lien e-mail ou d'OAuth) est
    // traitée avant la première navigation, pour que les gardes la voient
    provideAppInitializer(() => inject(AuthService).init()),
  ],
};
