import { h, rich } from '../core/dom';
import { decor, marque } from './commun';

/** Affichée tant que POAD_URL et POAD_ANON_KEY manquent : comment brancher l'application sur poad */
export const SetupPage = (): HTMLElement =>
  h('main', { class: 'scene', 'data-theme': 'soleil' }, decor(), h('header', { class: 'haut' }, marque()),
    h('div', { class: 'centre' }, h('div', { class: 'carte', style: 'max-width: 640px; text-align: left' },
      h('h1', { class: 'titre' }, 'Brancher l’application sur poad'),
      h('p', null, rich('POAD_URL et POAD_ANON_KEY manquent : l’application ne connaît pas son projet poad.')),
      h('p', null, rich('En local : poad init puis poad start à la racine du projet.')),
      h('p', null, rich('Sinon : renseignez ces deux variables dans .env.local (voir .env.example).')))));
