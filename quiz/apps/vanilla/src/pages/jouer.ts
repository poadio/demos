import { h } from '../core/dom';
import { alerte, annonce, AVATARS, consigne, etiquette, FORMES, jouer, joueurGarde, lirePartie, repondre, stores, tuile } from '../core/stores';
import { ecran, texte, type Suivre } from '../core/suivre';
import type { Page } from '../routes';
import { bouton, decor, forme } from './commun';

const partie = () => lirePartie(stores.partie.get().value);
const moi = () => stores.moi.get().value!;

/** Le téléphone d'un joueur : son pseudo, puis quatre formes à toucher */
export const JouerPage: Page = ({ params, onCleanup }) => {
  const code = params['code']!;
  document.title = `Jouer, partie ${code}`;
  let quitter: (() => void) | null = null;
  let profil = joueurGarde(code) ?? { pseudo: '', avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)]! };
  const entrer = (pseudo: string, avatar: string) => {
    profil = { pseudo, avatar };
    quitter?.();
    quitter = jouer(code, pseudo, avatar);
  };
  onCleanup(() => quitter?.());
  stores.moi.set({ id: '', choix: -1, refus: '', coupe: false });
  if (profil.pseudo) entrer(profil.pseudo, profil.avatar);

  return ecran([stores.partie, stores.moi, stores.chrono], onCleanup,
    () => { const p = partie(), m = moi(); return m.id ? `${p.phase}|${p.numero}|${m.choix}` : `inscription|${m.refus}`; },
    (suivre) => {
      const p = partie();
      const m = moi();
      return h('main', { class: `scene telephone ${m.id ? annonce(p, m.id, '').ton : ''}`, 'data-theme': p.quiz?.theme },
        decor(),
        bandeau(suivre),
        m.id ? etape(profil, suivre) : inscription(code, profil, entrer));
    });
};

function bandeau(suivre: Suivre): HTMLElement {
  const el = texte(suivre, () => alerte(partie(), moi()), 'p', { class: 'alerte', role: 'status' });
  suivre(() => (el.hidden = !el.textContent));
  return el;
}

function inscription(code: string, profil: { pseudo: string; avatar: string }, entrer: (pseudo: string, avatar: string) => void): HTMLElement {
  let avatar = profil.avatar;
  const champ = h('input', { class: 'poad-input', value: profil.pseudo, maxLength: 14, autocomplete: 'nickname', required: true }) as HTMLInputElement;
  const choix = AVATARS.map((a) => bouton(a, () => {
    avatar = a;
    choix.forEach((b, i) => ((b as HTMLElement & { pressed: boolean }).pressed = AVATARS[i] === a));
  }, { pressed: a === avatar, ariaLabel: `Avatar ${a}` }));
  return h('div', { class: 'centre' },
    h('form', { class: 'carte inscription', onsubmit: (e: Event) => { e.preventDefault(); entrer(champ.value.trim(), avatar); } },
      h('div', null, h('h1', { class: 'titre' }, 'Qui joue ?'), h('p', { class: 'discret' }, `Partie ${code}`)),
      moi().refus ? h('p', { role: 'alert' }, moi().refus) : null,
      h('label', null, 'Pseudo', champ),
      h('div', { class: 'avatars', role: 'group', 'aria-label': 'Avatar' }, choix),
      h('div', { class: 'action' }, h('poad-button', { type: 'submit' }, 'Entrer'))));
}

function etape(profil: { pseudo: string; avatar: string }, suivre: Suivre): HTMLElement {
  const p = partie();
  const m = moi();
  if (p.phase === 'question') {
    return h('div', { style: 'display: contents' },
      h('header', { class: 'haut' }, h('span', { class: 'pastille' }, etiquette(p)), texte(suivre, () => `${stores.chrono.get().value!.secondes} s`, 'span', { class: 'pastille', role: 'timer' })),
      h('h1', { class: 'titre consigne' }, p.question!.texte),
      h('div', { class: 'tuiles jouables' }, p.question!.choix.map((c, i) => h('div', { class: tuile(i, m.choix) }, bouton([forme(i), c], () => repondre(i), { disabled: m.choix >= 0, ariaLabel: `${c}, ${FORMES[i]}` })))),
      h('p', { class: 'consigne-jeu', role: 'status' }, consigne(m.choix)));
  }
  const a = annonce(p, m.id, profil.pseudo);
  return h('div', { class: 'centre', role: 'status' },
    a.rond ? h('span', { class: 'portrait', 'aria-hidden': 'true' }, profil.avatar) : null,
    a.haut ? h('p', { class: 'pastille' }, a.haut) : null,
    h('h1', { class: 'enonce petit' }, a.titre),
    a.detail ? h('p', { class: 'texte' }, a.detail) : null,
    a.rang ? h('p', { class: 'pastille' }, a.rang) : null,
    a.jauge ? h('div', { class: 'jauge', 'aria-hidden': 'true' }, h('i')) : null);
}
