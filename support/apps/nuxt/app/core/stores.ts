import type { PoadClient } from '@poadio/client-js';
import { storeManager } from '@poadio/data';

/**
 * LES STORES DE L'APPLICATION, les mêmes dans les quatre fronts (Angular, Next.js, Nuxt, sans framework).
 *
 * Le même écran sert le client et l'équipe : la base (RLS) rend à chacun ses tickets, ou tous à un agent. Quand le flow
 * a préparé une réponse, le ticket et le brouillon apparaissent tout seuls : les stores suivent les tables en direct.
 */
type Ligne = Record<string, unknown>;

const declare = (poad: PoadClient) =>
  storeManager.connect(poad).define({
    /** Une ligne si l'on fait partie de l'équipe, aucune sinon */
    agents: { keyColumn: 'user_id', realtime: false },
    tickets: { order: [['maj_le', 'desc']], pageSize: 50 },
    messages: { where: { ticket_id: ':ticket' }, params: { ticket: VIDE }, order: ['cree_le'], pageSize: 200 },
    /** Lu par l'équipe seulement : la base n'en rend aucun à un client */
    brouillons: { where: { ticket_id: ':ticket', statut: 'propose' }, params: { ticket: VIDE }, order: [['cree_le', 'desc']] },
  });

/** Aucun ticket choisi */
const VIDE = '00000000-0000-0000-0000-000000000000';

export let stores: ReturnType<typeof declare>;
let client: PoadClient;

/** Appelé une fois, à la création du client poad */
export function connectStores(poad: PoadClient): void {
  client = poad;
  stores = declare(poad);
}

/** À l'ouverture de l'écran : qui suis-je, et mes tickets */
export const ouvrir = (): void => {
  void stores.agents.load();
  void stores.tickets.load();
};
/** Affiche un ticket : ses messages, et le brouillon pour l'équipe */
export const voirTicket = (id?: string): void => {
  void stores.messages.load({ ticket: id || VIDE });
  void stores.brouillons.load({ ticket: id || VIDE });
};

/** Une erreur, en clair ; '' si tout va bien */
type Retour = { id: string; erreur: string };
const rendre = ({ data, error }: { data: unknown; error: { message: string } | null }): Retour => ({ id: String(data ?? ''), erreur: error?.message ?? '' });

export const creerTicket = async (sujet: string, message: string): Promise<Retour> => rendre(await client.rpc('ouvrir_ticket', { sujet, message }));
/** Valider un brouillon, corrigé ou non : il part au client, un flow envoie l'e-mail */
export const valider = async (brouillon: string, texte: string): Promise<Retour> => rendre(await client.rpc('valider_brouillon', { brouillon, texte }));
export const ecrire = async (ticket: string, corps: string, agent: boolean): Promise<Retour> => rendre(await client.from('messages').create({ ticket_id: ticket, corps, auteur: agent ? 'agent' : 'client' }));
export const resoudre = async (ticket: string): Promise<Retour> => rendre(await client.from('tickets').update({ where: { id: ticket }, set: { statut: 'resolu' } }));

/** Ce que voit chacun : l'équipe trie, le client attend */
export const statut = (t: Ligne, agent: boolean): { texte: string; ton: string } =>
  ({
    nouveau: agent ? { texte: 'À préparer', ton: 'info' } : { texte: 'Reçu', ton: 'info' },
    a_valider: agent ? { texte: 'À relire', ton: 'warning' } : { texte: 'En cours', ton: 'info' },
    repondu: { texte: 'Répondu', ton: 'success' },
    resolu: { texte: 'Résolu', ton: 'neutral' },
  })[String(t['statut'])] ?? { texte: '', ton: 'neutral' };

const CATEGORIES: Record<string, string> = { livraison: 'Livraison', retour: 'Retour', facture: 'Facture', technique: 'Technique', autre: 'Autre' };
export const categorie = (t: Ligne): string => CATEGORIES[String(t['categorie'])] ?? '';
export const urgent = (t: Ligne): boolean => t['priorite'] === 'haute' && t['statut'] !== 'resolu';
/** Brouillon écrit sans IA : dit tel quel, jamais présenté comme une réponse de l'IA */
export const origine = (b: Ligne): string => (b['origine'] === 'ia' ? 'Préparé par l’IA' : 'Exemple, sans IA');
export const sources = (b: Ligne): string[] => (b['articles'] as string[] | null) ?? [];

/** Qui parle, dans une bulle */
export const auteur = (m: Ligne, agent: boolean): string => `${m['auteur'] === 'agent' ? 'Équipe Roulibre' : agent ? 'Client' : 'Vous'}, ${quand(m['cree_le'])}`;
/** Le message est-il de mon côté ? */
export const deMoi = (m: Ligne, agent: boolean): boolean => (m['auteur'] === 'agent') === agent;

/** Les filtres de la liste */
export const FILTRES = [
  { value: 'ouverts', label: 'Ouverts' },
  { value: 'tous', label: 'Tous' },
];
/** Les tickets à montrer ; pour l'équipe, ceux à relire d'abord, les urgents en tête */
export const liste = (rows: readonly Ligne[], filtre: string, agent: boolean): Ligne[] => {
  const rang = (t: Ligne) => (agent && t['statut'] === 'a_valider' ? 0 : 2) + (agent && urgent(t) ? 0 : 1);
  return rows.filter((t) => filtre === 'tous' || (agent ? t['statut'] !== 'repondu' && t['statut'] !== 'resolu' : t['statut'] !== 'resolu')).sort((a, b) => rang(a) - rang(b));
};

const JOUR = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
const HEURE = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' });
export const quand = (v: unknown, maintenant = new Date()): string => {
  const d = new Date(String(v));
  return d.toDateString() === maintenant.toDateString() ? HEURE.format(d) : JOUR.format(d);
};
