import type { PoadClient } from '@poadio/client-js';
import { storeManager, type FieldInput } from '@poadio/data';

/**
 * LES STORES DE L'APPLICATION, les mêmes dans les quatre fronts (Angular, Next.js, Nuxt, sans framework).
 *
 * Chacun lit une table du projet et la SUIT EN DIRECT : quand le flux SNCF écrit un retard, la table, la carte ou la
 * fiche qui l'affiche change toute seule. Rien ne recharge la page, aucune requête n'est écrite dans les écrans.
 */

/** Gare affichée à l'ouverture : Paris Gare de Lyon */
const GARE = '87686006';

type Ligne = Record<string, unknown>;

const HEURE = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
const heure = (v: unknown): string => (v ? HEURE.format(new Date(String(v))) : '');

/** Deux minutes de marge après l'heure estimée */
const depuis = (): string => new Date(Date.now() - 2 * 60_000).toISOString();

/** « À l'heure », « + 12 min », « Supprimé » */
export const etat = (l: Ligne): string =>
  l['statut'] === 'supprime' ? 'Supprimé' : l['statut'] === 'absent' ? 'Pas annoncé' : Number(l['retard']) > 0 ? `+ ${String(l['retard'])} min` : 'À l’heure';

/** Colonnes communes ; `compute` : calculée à partir de la ligne */
const colonne = (field: string, header: string, compute: (l: Ligne) => string, width?: string): FieldInput => ({ field, header, compute, sortable: false, ...(width ? { width } : {}) });
const TRAIN = colonne('train', 'Train', (l) => `${String(l['categorie'] ?? 'Train')} ${String(l['numero'])}`, '11rem');
const ETAT = colonne('etat_train', 'État', etat, '8rem');

const declare = (poad: PoadClient) =>
  storeManager.connect(poad).define({
    // Toutes les gares, pour la liste de choix : la frappe cherche sur le serveur
    gares: {
      reference: true, keyColumn: 'code', select: ['code', 'nom'], order: ['nom'], search: ['nom'], realtime: false,
      fields: [{ field: 'code', roles: ['key'] }, { field: 'nom', roles: ['label', 'search'] }],
    },
    // Données locales : la gare choisie. La liste de choix y écrit, les deux tableaux la suivent (dependsOn)
    choix: { data: { gare: GARE }, fields: [{ field: 'gare', options: { store: 'gares' } }] },

    // Le tableau de la gare : les trains qui n'en sont pas encore partis
    departs: {
      table: 'passages', dependsOn: { store: 'choix', field: 'gare', param: 'gare' }, params: { depuis: depuis() },
      where: { gare_code: ':gare', depart: { gte: ':depuis' } }, order: ['depart_prevu'], pageSize: 15,
      fields: [colonne('heure', 'Départ', (l) => heure(l['depart_prevu']), '6rem'), TRAIN, { field: 'destination', header: 'Destination', sortable: false }, ETAT],
    },
    arrivees: {
      table: 'passages', dependsOn: { store: 'choix', field: 'gare', param: 'gare' }, params: { depuis: depuis() },
      where: { gare_code: ':gare', arrivee: { gte: ':depuis' } }, order: ['arrivee_prevue'], pageSize: 15,
      fields: [colonne('heure', 'Arrivée', (l) => heure(l['arrivee_prevue']), '6rem'), TRAIN, { field: 'provenance', header: 'Provenance', sortable: false }, ETAT],
    },

    // La carte lit les gares de la vue affichée, les plus actives d'abord
    carte: {
      table: 'gares', keyColumn: 'code', where: { trains: { gt: 0 } }, order: [['trains', 'desc']],
      fields: [{ field: 'nom', roles: ['label'] }, { field: 'latitude', type: 'number', roles: ['latitude'] }, { field: 'longitude', type: 'number', roles: ['longitude'] }, 'etat'],
    },

    // Un train : son résumé, et tous ses arrêts ; choisis par voirTrain()
    train: { table: 'trains', keyColumn: 'trip_id', where: { numero: ':numero' }, params: { numero: '' } },
    arrets: {
      table: 'passages', where: { numero: ':numero' }, params: { numero: '' }, order: ['ordre'], pageSize: 100,
      fields: [
        colonne('arrivee_h', 'Arrivée', (l) => heure(l['arrivee_prevue']), '6rem'), colonne('depart_h', 'Départ', (l) => heure(l['depart_prevu']), '6rem'),
        { field: 'gare', header: 'Gare', sortable: false }, ETAT,
      ],
    },

    // Mes trains : la base ne rend que ceux de l'utilisateur connecté. Une vue se relit quand ses tables changent.
    suivis: { order: ['numero'] },
    mesTrains: {
      view: 'mes_trains', order: ['depart'], realtimeFrom: ['trains', 'suivis'],
      fields: [
        colonne('heure', 'Départ', (l) => heure(l['depart']), '6rem'), TRAIN,
        { field: 'provenance', header: 'De', sortable: false }, { field: 'destination', header: 'À', sortable: false }, ETAT,
      ],
    },
  });

/** Prêts dès que le client poad existe : dans toute page, jamais au chargement d'un module */
export let stores: ReturnType<typeof declare>;

/** Appelé une fois, à la création du client poad */
export function connectStores(poad: PoadClient): void {
  stores = declare(poad);
}

/** Affiche une gare (code UIC) ; sans code, garde celle qui l'est déjà */
export function choisirGare(code: string | null | undefined): void {
  if (code) stores.choix.set({ gare: code });
}

/** Retire les trains partis, chaque minute ; rend la fonction qui arrête, à appeler en quittant la page */
export function retirerLesPartis(): () => void {
  const relire = () => {
    void stores.departs.load({ depuis: depuis() });
    void stores.arrivees.load({ depuis: depuis() });
  };
  relire();
  const minuterie = setInterval(relire, 60_000);
  return () => clearInterval(minuterie);
}

/** Affiche un train et ses arrêts */
export function voirTrain(numero: string): void {
  void stores.train.load({ numero });
  void stores.arrets.load({ numero });
}

/** Suivre un train, ou ne plus le suivre ; la base y met l'utilisateur et refuse ceux des autres */
export async function suivre(numero: string): Promise<boolean> {
  stores.suivis.insert({ numero });
  return stores.suivis.save();
}
export async function nePlusSuivre(numero: string): Promise<boolean> {
  const suivi = stores.suivis.get().rows.find((l) => l['numero'] === numero);
  if (!suivi) return true;
  stores.suivis.remove(suivi);
  return stores.suivis.save();
}

/** Colonnes montrées par chaque tableau, dans l'ordre ; leur titre et leur calcul sont déclarés dans les stores */
export const COLONNES = {
  departs: ['heure', 'train', 'destination', 'etat_train'],
  arrivees: ['heure', 'train', 'provenance', 'etat_train'],
  arrets: ['arrivee_h', 'depart_h', 'gare', 'etat_train'],
  mesTrains: ['heure', 'train', 'provenance', 'destination', 'etat_train'],
};

/** Couleurs de la carte, et leur légende */
export const COULEURS = { a_lheure: '#1a7f37', retard: '#d29922', gros_retard: '#cf222e', supprime: '#6e7781' };
export const LEGENDE = [
  { couleur: COULEURS.a_lheure, texte: 'à l’heure' },
  { couleur: COULEURS.retard, texte: '5 min et plus' },
  { couleur: COULEURS.gros_retard, texte: '15 min et plus' },
  { couleur: COULEURS.supprime, texte: 'supprimés' },
];
