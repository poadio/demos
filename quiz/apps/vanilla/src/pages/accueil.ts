import { h } from '../core/dom';
import { navigate } from '../core/router';
import { nouveauCode, pluriel, points, stores } from '../core/stores';
import { ecran } from '../core/suivre';
import type { Page } from '../routes';
import { bouton, decor, forme, marque } from './commun';

/** Accueil : rejoindre une partie avec son code, en animer une, et les derniers podiums en direct */
export const AccueilPage: Page = ({ onCleanup }) => {
  document.title = 'Quiz en direct';
  const rejoindre = (code: string) => code.length === 6 && navigate(`/jouer/${code}`);
  const otp = h('poad-otp', { length: 6, 'aria-label': 'Code de la partie', oncomplete: (e: Event) => rejoindre((e as CustomEvent<string>).detail) }) as HTMLElement & { value?: string };

  return h('main', null,
    h('section', { class: 'scene accueil', 'data-theme': 'soleil' },
      decor(),
      h('header', { class: 'haut' }, marque()),
      h('div', { class: 'ouverture' },
        h('div', null,
          h('h1', { class: 'geant' }, 'Toute la salle joue.'),
          h('p', { class: 'texte' }, 'Une question sur le grand écran, quatre formes sur chaque téléphone. Les réponses et le classement arrivent en direct.'),
        ),
        h('div', { class: 'carte' },
          h('h2', { class: 'titre' }, 'Rejoindre une partie'),
          h('p', { class: 'discret' }, 'Tapez le code affiché sur le grand écran.'),
          otp,
          h('div', { class: 'action' }, bouton('Rejoindre', () => rejoindre(otp.value ?? ''))),
        ),
      ),
    ),
    h('section', { class: 'suite' },
      h('h2', { class: 'titre' }, 'Animer un quiz'),
      ecran([stores.quiz], onCleanup, () => stores.quiz.get().status, () =>
        h('div', { class: 'grille' }, stores.quiz.get().rows.map((q, i) =>
          h('article', { class: 'quiz', 'data-theme': q.theme },
            forme(i % 4),
            h('span', { class: 'emoji', 'aria-hidden': 'true' }, q.emoji),
            h('h3', { class: 'titre' }, q.titre),
            h('p', null, q.accroche, h('br'), pluriel(q.questions, 'question')),
            h('div', { class: 'action' }, bouton('Animer', () => navigate(`/animer/${nouveauCode()}?quiz=${q.id}`), { ariaLabel: `Animer ${q.titre}` })),
          )))),
      ecran([stores.parties, stores.quiz], onCleanup, () => `${stores.quiz.get().status}|${stores.parties.get().rows.map((p) => p.id).join()}`, () => {
        const parties = stores.parties.get().rows;
        return h('div', { class: 'suite-podiums', hidden: !parties.length },
          h('h2', { class: 'titre' }, 'Derniers podiums'),
          h('ul', { class: 'podiums' }, parties.map((p) => h('li', null,
            h('b', null, stores.quiz.get().rows.find((q) => q.id === p.quiz_id)?.titre ?? ''),
            p.podium.map((j, i) => h('span', null, `${i + 1}. ${j.avatar} ${j.pseudo}, ${points(j.points)}`))))));
      }),
    ),
  );
};
