import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { loadEnv } from './app/core/env';
import { captureBrowserLogs } from './app/core/log';

// Erreurs, avertissements et navigation du navigateur vers le puits de logs du projet (poad logs <app>)
captureBrowserLogs();

// Variables d'environnement lues au démarrage (env.json), avant l'application
loadEnv()
  .then(() => bootstrapApplication(App, appConfig))
  .catch((err) => console.error(err));
