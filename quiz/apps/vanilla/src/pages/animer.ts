import { h } from '../core/dom';
import { query } from '../core/router';
import { adresse, animateurJoue, animer, avancement, avecRobots, barres, consigne, COUPURE, effectif, etiquette, inviterRobots, lancer, marches, points, repere, repondre, stores, suivant, tuile, vueAnimateur } from '../core/stores';
import { ecran, liste, texte, type Suivre } from '../core/suivre';
import type { Page } from '../routes';
import { bouton, confettis, decor, forme, marque } from './commun';

const partie = () => vueAnimateur(stores.partie.get().value, moi()?.id ?? '');
const moi = () => stores.moi.get().value;

/** Le grand écran : salle d'attente, questions, réponses, classement, podium */
export const AnimerPage: Page = ({ params, onCleanup }) => {
  const code = params['code']!;
  document.title = `Partie ${code}`;
  onCleanup(animer(code, query('quiz') ?? ''));
  return ecran([stores.partie, stores.moi, stores.chrono], onCleanup,
    () => { const p = partie(); return `${p.phase}|${p.numero}|${p.phase === 'attente' ? moi()?.refus : p.phase === 'question' ? moi()?.choix : ''}`; },
    (suivre) => {
      const p = partie();
      const nuit = p.phase === 'question' || p.phase === 'reponse';
      return h('main', { class: nuit ? 'scene nuit' : 'scene', 'data-theme': p.quiz?.theme },
        decor(),
        h('header', { class: 'haut' },
          p.quiz ? h('span', { class: 'marque' }, h('span', { class: 'emoji', 'aria-hidden': 'true' }, p.quiz.emoji), p.quiz.titre) : marque(),
          p.numero && p.phase !== 'podium' ? h('span', { class: 'pastille' }, etiquette(p)) : null,
          p.numero ? h('span', { class: 'pastille' }, `Code ${code}`) : null),
        coupure(suivre),
        etape(code, suivre));
    });
};

function coupure(suivre: Suivre): HTMLElement {
  const el = h('p', { class: 'alerte', role: 'status' }, COUPURE);
  suivre(() => (el.hidden = !moi()?.coupe));
  return el;
}

function etape(code: string, suivre: Suivre): HTMLElement {
  const p = partie();
  switch (p.phase) {
    case 'attente':
      return h('div', { class: 'centre' },
        h('h1', { class: 'enonce petit' }, moi()?.refus || 'Ouverture de la partie…'),
        moi()?.refus ? h('div', { class: 'action' }, bouton('Retour à l’accueil', () => location.assign('/'))) : null);

    case 'salle': {
      const go = bouton('Commencer', lancer);
      const robots = bouton('Ajouter des robots', inviterRobots, { variant: 'outline' });
      suivre(() => {
        robots.hidden = avecRobots(partie());
      });
      return h('div', { class: 'salle' },
        h('div', { class: 'carte invitation' },
          h('poad-qrcode', { value: adresse(code), 'aria-label': `Rejoindre la partie ${code}` }),
          h('p', null, 'ou tapez le code'),
          h('p', { class: 'code' }, `${code.slice(0, 3)} ${code.slice(3)}`),
          h('p', { class: 'discret' }, adresse(code).replace(/^https?:\/\//, ''))),
        h('div', { class: 'attente' },
          h('h1', { class: 'enonce' }, 'Sortez vos téléphones'),
          texte(suivre, () => effectif(partie()), 'p', { class: 'texte', role: 'status' }),
          liste(suivre, () => partie().joueurs, (j) => j.id, (j) => [h('span', { class: 'rond', 'aria-hidden': 'true' }, j.avatar), j.pseudo], { class: 'joueurs' }),
          h('div', { class: 'action' }, go, robots)));
    }

    case 'lecture':
      return h('div', { class: 'centre' }, h('h1', { class: 'enonce' }, p.question!.texte), h('div', { class: 'jauge', 'aria-hidden': 'true' }, h('i')));

    case 'question': {
      const choix = moi()?.choix ?? -1;
      const ici = animateurJoue(p);
      const chrono = h('div', { class: 'chrono', role: 'timer', 'aria-label': 'Temps restant' });
      suivre(() => {
        const c = stores.chrono.get().value!;
        chrono.textContent = String(c.secondes);
        chrono.style.setProperty('--part', String(c.part));
        chrono.classList.toggle('presse', c.secondes <= 5);
      });
      return h('div', { class: 'centre' },
        h('h1', { class: 'enonce petit' }, p.question!.texte),
        chrono,
        texte(suivre, () => avancement(partie()), 'p', { class: 'texte' }),
        h('div', { class: 'tuiles' }, p.question!.choix.map((c, i) => h('div', { class: tuile(i, choix) }, bouton([forme(i), c], () => repondre(i), { disabled: choix >= 0 })))),
        h('p', { class: 'consigne-jeu', role: 'status' }, consigne(choix, ici)),
        h('div', { class: 'action' }, bouton('Voir la réponse', suivant, { variant: 'outline' })));
    }

    case 'reponse':
      return h('div', { class: 'centre' },
        h('h1', { class: 'enonce petit' }, p.question!.texte),
        h('div', { class: 'tuiles' }, p.question!.choix.map((c, i) =>
          h('div', { class: `tuile t${i} ${i === p.bonne ? 'bonne' : 'fausse'}` },
            h('i', { class: 'barre', style: `width: ${barres(p)[i]}%` }), forme(i), h('span', null, c, repere(i, p, moi()?.choix ?? -1)), h('b', null, p.repartition?.[i])))),
        h('div', { class: 'pied' },
          h('p', { class: 'texte' }, p.anecdote),
          h('div', { class: 'action' }, bouton(p.numero < p.total ? 'Classement' : 'Podium', suivant))));

    case 'classement':
      return h('div', { class: 'centre' },
        h('h1', { class: 'enonce petit' }, 'Classement'),
        h('ol', { class: 'classement' }, p.joueurs.slice(0, 5).map((j, i) =>
          h('li', null, h('span', null, i + 1), h('span', { class: 'rond', 'aria-hidden': 'true' }, j.avatar), h('span', { class: 'nom' }, j.pseudo), h('span', { class: 'gain' }, j.gain ? `+ ${j.gain}` : ''), h('span', { class: 'total' }, points(j.points))))),
        h('div', { class: 'action' }, bouton('Question suivante', suivant)));

    case 'podium':
      return h('div', { class: 'centre' },
        confettis(),
        h('h1', { class: 'enonce petit' }, `Bravo ${p.joueurs[0]?.pseudo} !`),
        h('ol', { class: 'marches' }, marches(p).map((j) =>
          h('li', { class: `rang${j.rang}` }, h('span', { class: 'avatar', 'aria-hidden': 'true' }, j.avatar), h('span', { class: 'nom' }, j.pseudo), h('div', { class: 'bloc' }, j.rang, h('small', null, points(j.points)))))),
        h('div', { class: 'action' }, bouton('Nouvelle partie', () => location.assign('/'))));
  }
}
