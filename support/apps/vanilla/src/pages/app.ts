import { button, busy, field, message, tag } from '../components/ui';
import { h, input, region, type Child } from '../core/dom';
import { navigate } from '../core/router';
import { auteur, categorie, creerTicket, deMoi, ecrire, FILTRES, liste, origine, ouvrir, quand, resoudre, sources, statut, stores, urgent, valider, voirTicket } from '../core/stores';
import type { Page } from '../routes';

type Ligne = Record<string, unknown>;
const zone = (props: Record<string, unknown>): HTMLTextAreaElement => h('textarea', { class: 'poad-input', rows: 4, maxLength: 4000, ...props }) as HTMLTextAreaElement;

/** Un formulaire : l'action rend une erreur en clair, ou '' */
const formulaire = (champs: Child, libelle: string, agir: () => Promise<string>, autres: Child = null, icone = 'mail'): HTMLElement => {
  const erreur = h('div', { role: 'alert' });
  const envoyer = button(libelle, { type: 'submit' }, icone);
  return h(
    'form',
    {
      onsubmit: async (e: Event) => {
        e.preventDefault();
        const texte = await busy(envoyer, agir);
        erreur.replaceChildren(...(texte ? [message('danger', texte)] : []));
      },
    },
    champs, erreur, h('div', { class: 'actions' }, envoyer, autres),
  );
};

/** Les tickets à gauche, la conversation à droite : /app, /app/nouveau et /app/tickets/:id */
export const SupportPage: Page = ({ params, onCleanup }) => {
  const id = params['id'] ?? '';
  const nouveau = id === 'nouveau';
  ouvrir();
  voirTicket(nouveau ? '' : id);

  const agent = () => stores.agents.get().rows.length > 0;
  const ticket = (): Ligne | undefined => stores.tickets.get().rows.find((t) => t['id'] === id);

  // ── la liste ──
  let filtre = 'ouverts';
  const bascule = h('poad-segmented', { 'aria-label': 'Tickets montrés', value: filtre, options: FILTRES });
  const tickets = region(() => {
    const s = stores.tickets.get();
    const vus = liste(s.rows, filtre, agent());
    if (!vus.length) return h('p', { class: 'lead' }, s.status === 'ready' ? (agent() ? 'Rien à traiter.' : 'Aucune demande pour le moment.') : 'Chargement…');
    return h('ul', { class: 'tickets' }, vus.map((t) => {
      const e = statut(t, agent());
      return h('li', null, h('a', { class: 'ticket', href: `/app/tickets/${String(t['id'])}`, 'aria-current': t['id'] === id ? 'page' : null },
        h('strong', null, String(t['sujet'])),
        h('span', { class: 'ligne' }, tag(e.texte, e.ton), agent() && urgent(t) && tag('Urgent', 'danger'), agent() && categorie(t), h('time', null, quand(t['maj_le'])))));
    }));
  });
  bascule.addEventListener('change', (e) => {
    filtre = String((e as CustomEvent).detail);
    tickets.refresh();
  });
  const ajouter = region(() => !agent() && button('Nouvelle demande', { onclick: () => navigate('/app/tickets/nouveau') }, 'plus'));

  // ── la conversation ──
  const entete = region(() => {
    const t = ticket();
    if (!t) return h('p', { class: 'lead' }, stores.tickets.get().status === 'ready' ? 'Ce ticket n’existe pas, ou n’est pas à vous.' : 'Chargement…');
    const e = statut(t, agent());
    return h('header', null, h('h2', null, String(t['sujet'])),
      h('div', { class: 'infos' }, `N° ${String(t['numero'])}`, tag(e.texte, e.ton), agent() && urgent(t) && tag('Urgent', 'danger'), agent() && categorie(t) && tag(categorie(t))));
  });
  const bulles = region(() => h('ul', { class: 'bulles' }, stores.messages.get().rows.map((m) =>
    h('li', { class: `bulle${deMoi(m, agent()) ? ' moi' : ''}` }, h('small', null, auteur(m, agent())), h('p', null, String(m['corps']))))));
  const reponse = region(() => {
    const t = ticket();
    if (!t) return null;
    const clore = agent() && t['statut'] !== 'resolu' && button('Marquer résolu', { variant: 'outline', onclick: () => void resoudre(id) });
    const b = agent() ? stores.brouillons.get().rows[0] : undefined;
    if (b) {
      const texte = zone({ value: String(b['corps']), 'aria-label': 'Réponse à relire', rows: 7 });
      return h('section', { class: 'brouillon', 'aria-label': 'Réponse proposée' },
        h('header', null, h('h3', null, 'Réponse à relire'), tag(origine(b), b['origine'] === 'ia' ? 'info' : 'neutral')),
        sources(b).length > 0 && h('p', { class: 'sources' }, `D’après : ${sources(b).join(', ')}`),
        formulaire(texte, 'Valider et envoyer', async () => (await valider(String(b['id']), texte.value)).erreur, clore, 'check'));
    }
    const texte = zone({ 'aria-label': 'Votre message', placeholder: agent() ? 'Écrire au client…' : 'Ajouter un message…', required: true });
    // Le flow prépare une réponse ; l'équipe peut toujours écrire sans l'attendre
    const attente = agent() && t['statut'] === 'nouveau' && h('p', { class: 'attente', role: 'status' }, 'Une réponse se prépare…');
    return [attente, formulaire(texte, 'Envoyer', async () => {
      const { erreur } = await ecrire(id, texte.value, agent());
      if (!erreur) texte.value = '';
      return erreur;
    }, clore)];
  });

  const demande = (): HTMLElement => {
    const sujet = input({ required: true, minLength: 3, maxLength: 120, placeholder: 'Ma batterie ne charge plus' });
    const texte = zone({ required: true, placeholder: 'Dites-nous ce qui se passe, et depuis quand.' });
    return h('div', { class: 'fil' }, h('h2', null, 'Nouvelle demande'),
      formulaire([field({ label: 'Sujet' }, sujet), field({ label: 'Message' }, texte)], 'Envoyer', async () => {
        const r = await creerTicket(sujet.value, texte.value);
        if (!r.erreur) navigate(`/app/tickets/${r.id}`);
        return r.erreur;
      }));
  };

  // ── en direct : chaque zone suit ce qu'elle montre ; une réponse en cours de frappe n'est jamais effacée ──
  let etat = '';
  const suivreReponse = () => {
    const cle = `${agent()}|${ticket()?.['id']}|${ticket()?.['statut']}|${agent() ? stores.brouillons.get().rows[0]?.['id'] : ''}`;
    if (cle !== etat) reponse.refresh();
    etat = cle;
  };
  const tout = () => [tickets, ajouter, entete, bulles].forEach((r) => r.refresh());
  onCleanup(stores.agents.subscribe(() => (tout(), suivreReponse())));
  onCleanup(stores.tickets.subscribe(() => (tickets.refresh(), entete.refresh(), suivreReponse())));
  onCleanup(stores.messages.subscribe(() => bulles.refresh()));
  onCleanup(stores.brouillons.subscribe(suivreReponse));

  return h('section', { class: `page page-wide support${id ? ' ouvert' : ''}` },
    h('div', { class: 'colonne' }, h('div', { class: 'tete' }, bascule, ajouter.el), tickets.el),
    nouveau ? demande()
      : id ? h('div', { class: 'fil' }, h('a', { class: 'retour', href: '/app' }, '← Tous les tickets'), entete.el, bulles.el, reponse.el)
      : h('div', { class: 'fil vide' }, h('p', { class: 'lead' }, 'Choisissez un ticket pour lire la conversation.')));
};
