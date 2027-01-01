import type { Readable } from '@poadio/data';
import { h, replace, type Child, type Props } from './dom';

/**
 * Le DOM qui suit les stores. `ecran` ne redessine que lorsque sa clé change (une nouvelle étape de la partie) : les
 * animations ne repartent pas à chaque réponse reçue. Ce qui bouge entre-temps s'écrit avec `suivre`.
 */
export type Suivre = (maj: () => void) => void;

export function ecran(sources: Readable<unknown>[], onCleanup: (fn: () => void) => void, cle: () => string, rendu: (suivre: Suivre) => Node): HTMLElement {
  const el = h('div', { style: 'display: contents' });
  let derniere: string | null = null;
  let majs: (() => void)[] = [];
  const dessiner = () => {
    const k = cle();
    if (k !== derniere) {
      derniere = k;
      majs = [];
      replace(el, rendu((maj) => majs.push(maj)));
    }
    for (const maj of majs) maj();
  };
  for (const s of sources) onCleanup(s.subscribe(dessiner));
  dessiner();
  return el;
}

/** Un texte tenu à jour */
export function texte(suivre: Suivre, lire: () => string, tag = 'span', props?: Props): HTMLElement {
  const el = h(tag, props);
  suivre(() => {
    const t = lire();
    if (el.textContent !== t) el.textContent = t;
  });
  return el;
}

/** Une liste tenue à jour : un élément déjà là reste en place, seul un nouveau est créé (et s'anime) */
export function liste<T>(suivre: Suivre, lire: () => T[], id: (x: T) => string, rendu: (x: T) => Child, props?: Props): HTMLElement {
  const el = h('ul', props);
  const vus = new Map<string, HTMLElement>();
  suivre(() => {
    const items = lire();
    const ids = new Set(items.map(id));
    for (const [k, li] of vus) if (!ids.has(k)) (li.remove(), vus.delete(k));
    for (const x of items) {
      if (vus.has(id(x))) continue;
      const li = h('li', null, rendu(x));
      vus.set(id(x), li);
      el.append(li);
    }
  });
  return el;
}
