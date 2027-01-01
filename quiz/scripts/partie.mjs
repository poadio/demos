// Une partie entière jouée sur le vrai salon, sans navigateur : node scripts/partie.mjs (backend démarré, environ 40 s).
// Vérifie ce qu'un écran ne montre pas : la bonne réponse ne fuit jamais, un joueur rechargé garde ses points, seul
// l'écran d'animation commande, le podium arrive en base. Aucune dépendance.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ici = dirname(fileURLToPath(import.meta.url));
const { fromPoadProject } = await import('../apps/vanilla/scripts/env.mjs');
const { POAD_URL: url, POAD_ANON_KEY: cle } = { ...fromPoadProject(process.env.QUIZ_PROJET || resolve(ici, '..')), ...process.env };
assert.ok(url && cle, 'backend introuvable : poad start');
const code = String(Math.floor(100000 + Math.random() * 900000));

function entrer(salon = code) {
  const ws = new WebSocket(`${url.replace(/^http/, 'ws')}/rooms/v1/quiz/${salon}?apikey=${cle}&access_token=${cle}`);
  const c = { ws, etat: {}, refus: [], recus: [], attentes: new Set(), envoyer: (type, data = {}) => ws.send(JSON.stringify({ type, data })) };
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.poad === 'state') {
      c.etat = m.full ?? { ...c.etat, ...m.patch };
      const e = c.etat;
      if (['attente', 'salle', 'lecture', 'question'].includes(e.phase)) {
        assert.equal(e.bonne ?? null, null, 'la bonne réponse a fui');
        assert.ok(!e.repartition && !e.anecdote, 'un indice a fui');
        assert.ok((e.joueurs ?? []).every((j) => !j.gain && !('choix' in j) && !('cle' in j)), 'un joueur en dit trop');
      }
      if (e.phase === 'lecture') assert.deepEqual(e.question.choix, [], 'les choix arrivent après la lecture');
    } else if (m.poad === 'refused') c.refus.push(m.message);
    else if (!m.poad) c.recus.push(m);
    for (const f of c.attentes) f();
  };
  c.quand = (test, quoi, ms = 9000) =>
    new Promise((ok, non) => {
      const fin = setTimeout(() => (c.attentes.delete(f), non(new Error(`attendu : ${quoi} (phase ${c.etat.phase}, refus ${c.refus.join(' / ')})`))), ms);
      const f = () => test() && (clearTimeout(fin), c.attentes.delete(f), ok());
      c.attentes.add(f);
      f();
    });
  c.phase = (p, n) => c.quand(() => c.etat.phase === p && (!n || c.etat.numero === n), `${p} ${n ?? ''}`);
  return new Promise((ok, non) => ((ws.onopen = () => ok(c)), (ws.onerror = () => non(new Error('connexion refusée')))));
}

const perdu = await entrer('000000');
perdu.envoyer('jouer', { pseudo: 'Perdu', cle: 'p' });
await perdu.quand(() => perdu.refus.includes('Aucune partie n’a ce code.'), 'un code inconnu est refusé');
perdu.ws.close();

const ecran = await entrer();
ecran.envoyer('animer', { quiz: 'mots', cle: 'ecran' });
await ecran.phase('salle');
let zoe = await entrer();
const max = await entrer();
zoe.envoyer('jouer', { pseudo: 'Zoé', avatar: '🦊', cle: 'zoe' });
await zoe.quand(() => zoe.recus.some((m) => m.type === 'bienvenue'), 'bienvenue');
max.envoyer('jouer', { pseudo: 'zoé', cle: 'max' });
await max.quand(() => max.refus.includes('Ce pseudo est déjà pris.'), 'pseudo déjà pris');
max.envoyer('jouer', { pseudo: '  Max  ', cle: 'max' });
await max.quand(() => max.recus.some((m) => m.type === 'bienvenue'), 'bienvenue');
max.envoyer('lancer');
await max.quand(() => max.refus.some((r) => r.startsWith('Seul')), 'un joueur ne lance pas la partie');
ecran.envoyer('robots');
await ecran.quand(() => ecran.etat.joueurs.length === 8, 'six robots');
ecran.envoyer('lancer');

const points = () => ecran.etat.joueurs.find((j) => j.pseudo === 'Zoé').points;
for (let n = 1; n <= 8; n++) {
  await Promise.all([ecran.phase('question', n), zoe.phase('question', n)]);
  if (n === 1) {
    ecran.envoyer('repondre', { choix: 1 });
    await ecran.quand(() => ecran.etat.joueurs.some((j) => j.pseudo === 'Animateur' && j.repondu), 'réponse depuis le grand écran');
    zoe.envoyer('repondre', { choix: 1 });
    zoe.envoyer('repondre', { choix: 2 });
    await zoe.quand(() => zoe.refus.includes('Votre réponse est déjà partie.'), 'une seule réponse');
    max.envoyer('repondre', { choix: 9 });
    await max.quand(() => max.refus.includes('Ce choix n’existe pas.'), 'choix hors liste');
  }
  if (n === 2) {
    // Rechargement en pleine partie : même joueur, mêmes points
    const avant = points();
    assert.ok(avant >= 500, 'une bonne réponse rapide rapporte');
    zoe.ws.close();
    await ecran.quand(() => ecran.etat.joueurs.some((j) => j.pseudo === 'Zoé' && !j.present), 'absence vue');
    zoe = await entrer();
    zoe.envoyer('jouer', { cle: 'zoe' });
    await ecran.quand(() => ecran.etat.joueurs.some((j) => j.pseudo === 'Zoé' && j.present), 'retour vu');
    assert.equal(points(), avant);
  }
  ecran.envoyer('suivant');
  await ecran.phase('reponse', n);
  assert.ok(ecran.etat.bonne !== null && ecran.etat.repartition.length === 4);
  ecran.envoyer('suivant');
  if (n < 8) {
    await ecran.phase('classement', n);
    ecran.envoyer('suivant');
  }
}
await ecran.phase('podium');
const lire = async (chemin) => (await fetch(`${url}/rest/v1/${chemin}`, { headers: { apikey: cle, Authorization: `Bearer ${cle}` } })).json();
await new Promise((ok) => setTimeout(ok, 800));
const parties = await lire(`parties?where=${encodeURIComponent(JSON.stringify({ code }))}`);
const liste = Array.isArray(parties) ? parties : [];
assert.equal(liste?.length, 1, `podium en base : ${JSON.stringify(parties).slice(0, 200)}`);
assert.equal(liste[0].joueurs, 3);
for (const c of [ecran, zoe, max]) c.ws.close();
console.log(`✔ partie ${code} : 8 questions, ${ecran.etat.joueurs.length} joueurs, aucune réponse n'a fui, podium enregistré`);
process.exit(0);
