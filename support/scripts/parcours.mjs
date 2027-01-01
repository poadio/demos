// Le parcours entier, sans navigateur : un client écrit, le flow prépare, un agent valide, l'e-mail part.
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ici = dirname(fileURLToPath(import.meta.url));
const { fromPoadProject } = await import('../apps/vanilla/scripts/env.mjs');
const { POAD_URL: url, POAD_ANON_KEY: cle } = { ...fromPoadProject(process.env.SUPPORT_PROJET || resolve(ici, '..')), ...process.env };
if (!url || !cle) throw new Error('backend introuvable : poad start');

/** Celui des comptes d'essai de poad/seed.sql */
const MOT_DE_PASSE = process.env.SUPPORT_MOT_DE_PASSE || 'support-demo';

const appel = async (jeton, chemin, corps) => {
  const r = await fetch(url + chemin, { method: corps ? 'POST' : 'GET', headers: { apikey: cle, Authorization: `Bearer ${jeton}`, 'content-type': 'application/json' }, body: corps && JSON.stringify(corps) });
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new Error(`${chemin.split('?')[0]} : ${r.status} ${JSON.stringify(d?.error ?? d)}`);
  return d?.data ?? d;
};
const entrer = async (email) => (await appel(cle, '/auth/v1/token?grant_type=password', { email, password: MOT_DE_PASSE })).access_token;
const lire = (jeton, table, where) => appel(jeton, `/rest/v1/${table}?where=${encodeURIComponent(JSON.stringify(where))}`);
const attendre = async (quoi, f) => { for (let i = 0; i < 60; i++) { const v = await f(); if (v) return v; await new Promise((r) => setTimeout(r, 500)); } throw new Error(`jamais arrivé : ${quoi}`); };

const [lea, marc, sam] = await Promise.all(['lea', 'marc', 'sam'].map((n) => entrer(`${n}@support.test`)));
const id = await appel(lea, '/rest/v1/rpc/ouvrir_ticket', { sujet: 'Batterie en panne', message: 'Bonjour, la batterie ne charge plus depuis 3 jours, le voyant reste éteint.' });
const ticket = await attendre('le ticket trié', async () => (await lire(sam, 'tickets', { id, statut: 'a_valider' }))[0]);
const [brouillon] = await lire(sam, 'brouillons', { ticket_id: id });
if ((await lire(lea, 'brouillons', { ticket_id: id })).length) throw new Error('le client voit le brouillon');
if ((await lire(marc, 'tickets', { id })).length) throw new Error('un autre client voit le ticket');
await appel(sam, '/rest/v1/rpc/valider_brouillon', { brouillon: brouillon.id, texte: `${brouillon.corps}\n(relu par Sam)` });
const recu = (await lire(lea, 'messages', { ticket_id: id, auteur: 'agent' }))[0];
if (!recu?.corps.includes('relu par Sam')) throw new Error('le client ne lit pas la réponse relue');
console.log(`✔ ticket ${ticket.numero} : ${ticket.categorie}, priorité ${ticket.priorite}, brouillon « ${brouillon.origine} » (${brouillon.articles.join(', ')}), validé et lu par le client`);
