import { h, type Child, type Props } from '../core/dom';
import { CONFETTIS } from '../core/stores';

/** Les quatre formes, derrière chaque scène */
export const decor = (): HTMLElement => h('div', { class: 'decor', 'aria-hidden': 'true' }, [0, 1, 2, 3].map((i) => forme(i)));
export const forme = (i: number): HTMLElement => h('i', { class: `forme f${i}`, 'aria-hidden': 'true' });

export const marque = (): HTMLElement =>
  h('a', { class: 'marque', href: '/' }, h('img', { src: '/logo.svg', alt: '', width: 40, height: 40 }), 'Quiz en direct');

export const bouton = (libelle: Child, onclick: () => void, props?: Props): HTMLElement => h('poad-button', { type: 'button', onclick, ...props }, libelle);

export const confettis = (): HTMLElement =>
  h('div', { class: 'confettis', 'aria-hidden': 'true' },
    CONFETTIS.map(({ forme: f, ...style }) => h('i', { class: `forme f${f}`, style })));
