import { Routes } from '@angular/router';

/** Les trois écrans. :code et ?quiz= arrivent dans les input() du composant. */
export const routes: Routes = [
  { path: '', pathMatch: 'full', loadComponent: () => import('./pages/accueil') },
  { path: 'animer/:code', loadComponent: () => import('./pages/animer') },
  { path: 'jouer/:code', loadComponent: () => import('./pages/jouer') },
  { path: '**', redirectTo: '' },
];
