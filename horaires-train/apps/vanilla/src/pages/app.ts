import { button } from '../components/ui';
import { auth } from '../core/auth';
import { h, region } from '../core/dom';
import { current, navigate } from '../core/router';
import { watch } from '../core/store';
import { choisirGare, COLONNES, COULEURS, etat, LEGENDE, nePlusSuivre, retirerLesPartis, stores, suivre, voirTrain } from '../core/stores';
import type { Page } from '../routes';

const source = () => h('p', { class: 'source' }, 'Horaires et gares : SNCF, données ouvertes (licence ODbL). Mise à jour toutes les 30 secondes.');

/** Une ligne de tableau mène au train */
function versLeTrain(table: HTMLElement): HTMLElement {
  table.addEventListener('rowclick', (e) => navigate(`/app/trains/${String((e as CustomEvent<{ row: Record<string, unknown> }>).detail.row['numero'])}`));
  return table;
}

/** Les départs et les arrivées d'une gare : /app?gare=87686006 */
export const DeparturesPage: Page = ({ onCleanup }) => {
  choisirGare(new URLSearchParams(current.get().search).get('gare'));
  onCleanup(retirerLesPartis());

  const choix = h('poad-field', { plain: true, class: 'gare', store: stores.choix, field: 'gare' }, h('poad-combo', { dropdown: true, 'aria-label': 'Gare', placeholder: 'Chercher une gare…' }));

  let sens = 'departs';
  const tableau = region(() =>
    versLeTrain(h('poad-table', { class: 'cliquable', store: sens === 'departs' ? stores.departs : stores.arrivees, fields: sens === 'departs' ? COLONNES.departs : COLONNES.arrivees, hoverable: true, emptyMessage: 'Aucun train annoncé dans cette gare pour le moment.' })),
  );
  const bascule = h('poad-segmented', { 'aria-label': 'Sens', value: sens, options: [{ value: 'departs', label: 'Départs' }, { value: 'arrivees', label: 'Arrivées' }] });
  bascule.addEventListener('change', (e) => {
    sens = String((e as CustomEvent).detail);
    tableau.refresh();
  });

  return h('section', { class: 'page page-wide' }, h('div', { class: 'barre' }, choix, bascule), tableau.el, source());
};

/** Les gares sur la carte, colorées selon le retard ; un clic ouvre la gare */
export const MapPage: Page = () => {
  const gares = h('poad-map-layer', { id: 'gares', label: 'Gares', tooltip: 'nom', store: stores.carte, mapStyle: { color: { field: 'etat', categories: COULEURS }, radius: 5 } });
  const carte = h('poad-map', { basemap: 'osm', height: '560px', 'aria-label': 'Gares et retards', center: [2.4, 46.6], zoom: 5 }, gares);
  carte.addEventListener('featureclick', (e) => navigate(`/app?gare=${String((e as CustomEvent<{ properties: Record<string, unknown> }>).detail.properties['code'])}`));
  return h(
    'section',
    { class: 'page page-wide' },
    h('ul', { class: 'legende' }, h('li', null, 'Plus grand retard en gare :'), LEGENDE.map((l) => h('li', null, h('i', { style: { background: l.couleur } }), l.texte))),
    h('div', { class: 'carte' }, carte),
    source(),
  );
};

/** Un train et ses arrêts : /app/trains/:numero */
export const TrainPage: Page = ({ params, onCleanup }) => {
  const numero = params['numero'] ?? '';
  void voirTrain(numero);

  const entete = region(() => {
    const s = stores.train.get();
    const train = s.rows[0];
    if (!train) return h('p', { class: 'lead' }, s.status === 'ready' ? `Le train ${numero} n’est pas annoncé en ce moment.` : 'Recherche du train…');
    return [h('h2', { class: 'trajet' }, `${String(train['provenance'])} → ${String(train['destination'])}`), h('p', { class: 'lead' }, `${String(train['categorie'])} ${numero} · ${etat(train)}`)];
  });
  const bouton = region(() => {
    if (!auth.get().session) return button('Se connecter pour suivre ce train', { variant: 'outline', onclick: () => navigate(`/login?next=${encodeURIComponent(`/app/trains/${numero}`)}`) }, 'log-in');
    return stores.suivis.get().rows.some((l) => l['numero'] === numero)
      ? button('Ne plus suivre', { variant: 'outline', onclick: () => void nePlusSuivre(numero) }, 'star-off')
      : button('Suivre ce train', { onclick: () => void suivre(numero) }, 'star');
  });
  onCleanup(stores.train.subscribe(() => entete.refresh()));
  onCleanup(stores.suivis.subscribe(() => bouton.refresh()));
  if (auth.get().session) void stores.suivis.load();

  const page = h('section', { class: 'page page-wide' }, h('div', null, entete.el), h('div', { class: 'barre' }, bouton.el), h('poad-table', { store: stores.arrets, fields: COLONNES.arrets }), source());
  watch(page, auth, () => bouton.refresh());
  return page;
};

/** Les trains suivis (garde signedIn) : la base ne rend que ceux de l'utilisateur connecté */
export const MyTrainsPage: Page = () =>
  h(
    'section',
    { class: 'page page-wide' },
    h('p', { class: 'lead' }, 'Vos trains, avec leur retard en direct. Pour en ajouter un, ouvrez-le depuis une gare et cliquez sur « Suivre ce train ».'),
    versLeTrain(h('poad-table', { class: 'cliquable', store: stores.mesTrains, fields: COLONNES.mesTrains, hoverable: true, emptyMessage: 'Vous ne suivez aucun train.' })),
    source(),
  );
