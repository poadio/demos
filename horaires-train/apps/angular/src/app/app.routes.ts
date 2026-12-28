import { Routes } from '@angular/router';
import { configured, signedIn, signedOut } from './core/guards';

/**
 * Routes du mode « classic » (défaut), écrites à la main. En mode « files »
 * (package.json, "poad": { "routing": "files" }), elles sont générées depuis
 * l'arborescence de src/app/pages et ce fichier n'est plus lu.
 * data.title donne le titre affiché en tête du canevas.
 */
export const routes: Routes = [
  // Hors du cadre : connexion, étapes d'authentification
  { path: '', pathMatch: 'full', redirectTo: 'app' },
  { path: 'setup', loadComponent: () => import('./pages/setup') },
  { path: 'login', canActivate: [configured, signedOut], loadComponent: () => import('./pages/(auth)/login') },
  { path: 'reset', canActivate: [signedIn({ mfa: false })], loadComponent: () => import('./pages/(auth)/reset') },
  { path: 'mfa', canActivate: [signedIn({ mfa: false })], loadComponent: () => import('./pages/(auth)/mfa') },

  // Dans le cadre de l'application (rail + barre du haut + canevas)
  {
    path: 'app',
    canActivate: [configured],
    loadComponent: () => import('./pages/app/_layout'),
    children: [
      { path: '', pathMatch: 'full', data: { title: 'Départs et arrivées' }, loadComponent: () => import('./pages/app/index') },
      { path: 'carte', data: { title: 'Carte des retards' }, loadComponent: () => import('./pages/app/carte') },
      { path: 'trains/:numero', data: { title: 'Un train' }, loadComponent: () => import('./pages/app/trains/[numero]') },
      { path: 'mes-trains', data: { title: 'Mes trains' }, canActivate: [signedIn()], loadComponent: () => import('./pages/app/mes-trains') },
      { path: 'account', data: { title: 'Mon compte' }, canActivate: [signedIn()], loadComponent: () => import('./pages/app/account') },
      // Page réservée à un rôle : canActivate: [signedIn({ roles: ['admin'] })]
    ],
  },
  { path: '**', redirectTo: '' },
];
