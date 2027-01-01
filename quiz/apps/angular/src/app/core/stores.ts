import type { PoadClient } from '@poadio/client-js';
import { storeManager } from '@poadio/data';

/**
 * LES STORES DE L'APPLICATION, les mêmes dans les quatre fronts (Angular, Next.js, Nuxt, sans framework).
 *
 * `partie` n'est pas une table : c'est l'état d'un SALON, le petit serveur qui tient la partie (poad/rooms/quiz). Il
 * change en direct sur tous les écrans, et un écran lui parle par `send`. Les points, le chronomètre et les bonnes
 * réponses sont décidés là-bas : rien ici ne permet de tricher.
 */

export interface Quiz { id: string; titre: string; accroche: string; emoji: string; theme: string; questions: number }
export interface Podium { id: string; quiz_id: string; joueurs: number; podium: { pseudo: string; avatar: string; points: number }[] }
export interface Joueur { id: string; pseudo: string; avatar: string; points: number; gain: number; serie: number; repondu: boolean; present: boolean }
export interface Partie {
  phase: 'attente' | 'salle' | 'lecture' | 'question' | 'reponse' | 'classement' | 'podium';
  quiz: { id: string; titre: string; emoji: string; theme: string } | null;
  animateur: boolean;
  numero: number;
  total: number;
  question: { texte: string; choix: string[] } | null;
  duree: number;
  reste: number;
  /** Connue seulement une fois la question finie */
  bonne: number | null;
  anecdote: string;
  repartition: number[] | null;
  joueurs: Joueur[];
}

const VIDE: Partie = { phase: 'attente', quiz: null, animateur: false, numero: 0, total: 0, question: null, duree: 0, reste: 0, bonne: null, anecdote: '', repartition: null, joueurs: [] };
const PERSONNE = { id: '', choix: -1, refus: '', coupe: false };

const declare = (poad: PoadClient) =>
  storeManager.connect(poad).define({
    // Le catalogue, et les derniers podiums : une partie qui se termine quelque part s'ajoute toute seule
    quiz: { row: {} as Quiz, order: ['ordre'], realtime: false },
    parties: { row: {} as Podium, order: [['terminee_le', 'desc']], pageSize: 4 },

    // La partie en cours : key = son code, posé par animer() ou jouer()
    partie: { room: 'quiz', key: null, row: {} as Partie },

    // Données locales : ce que cet écran sait de lui-même, et le chronomètre
    moi: { data: { ...PERSONNE } },
    chrono: { data: { secondes: 0, part: 0 } },
  });

/** Prêts dès que le client poad existe : dans toute page, jamais au chargement d'un module */
export let stores: ReturnType<typeof declare>;

/** Appelé une fois, à la création du client poad */
export function connectStores(poad: PoadClient): void {
  stores = declare(poad);
}

/** L'état de la partie, vide tant que le salon n'a pas répondu */
export const lirePartie = (valeur: Partie | null | undefined): Partie => ({ ...VIDE, ...valeur });

/** Ce que voit le grand écran : rien tant que le salon ne l'a pas reconnu comme animateur de cette partie */
export const vueAnimateur = (valeur: Partie | null | undefined, id: string): Partie => (id ? lirePartie(valeur) : VIDE);

/** Secret de cet onglet : le salon y reconnaît l'écran après un rechargement. Un autre onglet est un autre joueur. */
function cle(): string {
  const gardee = sessionStorage.getItem('quiz.cle');
  if (gardee) return gardee;
  const neuve = Array.from(crypto.getRandomValues(new Uint8Array(16)), (o) => o.toString(16).padStart(2, '0')).join('');
  sessionStorage.setItem('quiz.cle', neuve);
  return neuve;
}

export const nouveauCode = (): string => String(100_000 + (crypto.getRandomValues(new Uint32Array(1))[0]! % 900_000));

/** Entre dans le salon et s'y présente, à l'arrivée comme après une coupure. Rend la fonction qui le quitte. */
function entrer(code: string, type: string, donnees: Record<string, unknown>): () => void {
  stores.moi.set({ ...PERSONNE });
  const presenter = () => stores.partie.send(type, { ...donnees, cle: cle() });
  let echeance = 0;
  let question = '';
  const arrets = [
    stores.partie.onRoom((e) => {
      if (e.kind === 'joined' || e.kind === 'restored') {
        stores.moi.set({ coupe: false, refus: '' });
        presenter();
      } else if (e.kind === 'message' && e.type === 'bienvenue') {
        const { id, choix } = e.data as { id: string; choix: number | null };
        stores.moi.set({ id, choix: choix ?? -1, refus: '' });
      } else if (e.kind === 'refused' || e.kind === 'error') stores.moi.set({ refus: e.message });
      else if (e.kind === 'lost') stores.moi.set({ coupe: true });
    }),
    stores.partie.subscribe(() => {
      const p = lirePartie(stores.partie.get().value);
      // Nouvelle question : plus de réponse en cours. Le temps vient du salon en durée, l'heure du téléphone importe peu.
      const suivante = `${p.phase}|${p.numero}|${p.reste}`;
      if (suivante === question) return;
      question = suivante;
      echeance = p.phase === 'question' ? Date.now() + p.reste : 0;
      if (p.phase === 'lecture' && stores.moi.get().value?.choix !== -1) stores.moi.set({ choix: -1 });
      battre(echeance, p.duree);
    }),
  ];
  const horloge = setInterval(() => echeance && battre(echeance, lirePartie(stores.partie.get().value).duree), 200);
  stores.partie.setKey(code);
  return () => {
    clearInterval(horloge);
    for (const arret of arrets) arret();
    stores.partie.setKey(null);
  };
}

function battre(echeance: number, duree: number): void {
  const reste = Math.max(0, echeance - Date.now());
  const suivant = { secondes: Math.ceil(reste / 1000), part: duree ? Math.round((reste / duree) * 100) : 0 };
  const avant = stores.chrono.get().value;
  if (avant?.secondes !== suivant.secondes || avant.part !== suivant.part) stores.chrono.set(suivant);
}

/** L'écran projeté : ouvre la partie avec ce quiz */
export const animer = (code: string, quiz: string): (() => void) => entrer(code, 'animer', { quiz });
/** Un téléphone : rejoint la partie */
export const jouer = (code: string, pseudo: string, avatar: string): (() => void) => {
  sessionStorage.setItem(`quiz.joueur.${code}`, JSON.stringify({ pseudo, avatar }));
  return entrer(code, 'jouer', { pseudo, avatar });
};
/** Le joueur de cet onglet s'il recharge la page en pleine partie */
export function joueurGarde(code: string): { pseudo: string; avatar: string } | null {
  return JSON.parse(sessionStorage.getItem(`quiz.joueur.${code}`) ?? 'null') as { pseudo: string; avatar: string } | null;
}

export function repondre(choix: number): void {
  stores.moi.set({ choix });
  stores.partie.send('repondre', { choix });
}
export const inviterRobots = (): void => stores.partie.send('robots');
export const lancer = (): void => stores.partie.send('lancer');
export const suivant = (): void => stores.partie.send('suivant');

/** Ce que les écrans affichent, calculé une fois pour les quatre applications */
export const AVATARS = ['🦊', '🐙', '🦉', '🐸', '🦁', '🐼', '🦄', '🐝', '🐳', '🦖', '🐧', '🦩'];
export const FORMES = ['étoile', 'lune', 'croix', 'goutte'];
export const points = (n: number): string => `${new Intl.NumberFormat('fr-FR').format(n)} pt${n > 1 ? 's' : ''}`;
export const pluriel = (n: number, mot: string): string => `${n} ${mot}${n > 1 ? 's' : ''}`;
/** L'adresse à ouvrir sur les téléphones */
export const adresse = (code: string): string => `${location.origin}/jouer/${code}`;

/** Largeurs des barres de résultat, de 0 à 100 */
export const barres = (p: Partie): number[] => {
  const max = Math.max(1, ...(p.repartition ?? []));
  return (p.repartition ?? []).map((n) => Math.round((n / max) * 100));
};
/** Le podium dans l'ordre où il se dessine : deuxième, premier, troisième */
export const marches = (p: Partie): (Joueur & { rang: number })[] =>
  [1, 0, 2].flatMap((i) => (p.joueurs[i] ? [{ ...p.joueurs[i], rang: i + 1 }] : []));

const ordinal = (n: number): string => (n === 1 ? '1er' : `${n}e`);
/** Ce que lit un joueur entre deux questions : selon le salon, pas selon le bouton touché */
export function bilan(p: Partie, id: string): { ton: 'juste' | 'faux'; titre: string; detail: string; rang: string } {
  const place = p.joueurs.findIndex((j) => j.id === id);
  const moi = p.joueurs[place];
  if (!moi) return { ton: 'faux', titre: 'Partie en cours', detail: 'Vous jouerez à la prochaine question.', rang: '' };
  const devant = p.joueurs[place - 1];
  const rang = `${ordinal(place + 1)} sur ${p.joueurs.length}, ${points(moi.points)}`;
  if (p.phase === 'podium') {
    return { ton: place < 3 ? 'juste' : 'faux', titre: place === 0 ? 'Victoire !' : place < 3 ? 'Sur le podium !' : 'Bien joué !', detail: p.quiz?.titre ?? '', rang };
  }
  if (!moi.gain) return { ton: 'faux', titre: moi.repondu ? 'Raté' : 'Temps écoulé', detail: `C’était : ${p.question?.choix[p.bonne ?? 0] ?? ''}`, rang };
  const detail = moi.serie > 1 ? `${moi.serie} bonnes réponses d’affilée` : devant ? `${points(devant.points - moi.points)} derrière ${devant.pseudo}` : 'Vous êtes en tête';
  return { ton: 'juste', titre: `+ ${points(moi.gain)}`, detail, rang };
}

/** Ce que montre le téléphone hors des questions : l'avatar, un titre, un détail, un rang */
export function annonce(p: Partie, id: string, pseudo: string): { rond: boolean; haut: string; titre: string; detail: string; rang: string; jauge: boolean; ton: string } {
  const a = { rond: true, haut: '', titre: pseudo, detail: 'Vous êtes dans la salle. Regardez le grand écran.', rang: '', jauge: false, ton: '' };
  if (p.phase === 'attente' || p.phase === 'salle') return a;
  if (p.phase === 'lecture') return { ...a, rond: false, haut: etiquette(p), titre: p.question?.texte ?? '', detail: '', jauge: true };
  if (p.phase === 'question') return { ...a, ton: 'nuit' };
  return { ...a, ...bilan(p, id) };
}
export const etiquette = (p: Partie): string => `Question ${p.numero} sur ${p.total}`;
/** « 4 sur 7 joueurs » pendant une question */
export const avancement = (p: Partie): string => `${p.joueurs.filter((j) => j.repondu).length} sur ${pluriel(p.joueurs.filter((j) => j.present).length, 'joueur')}`;
export const effectif = (p: Partie): string => (p.joueurs.length ? `${pluriel(p.joueurs.length, 'joueur')} dans la salle` : 'Les joueurs apparaissent ici en arrivant.');
/** L'écran d'animation joue-t-il aussi ? */
export const animateurJoue = (p: Partie): boolean => p.joueurs.some((j) => j.avatar === '🎤');
/** La tuile touchée reste entourée, les autres s'effacent */
export const tuile = (i: number, choix: number): string => `tuile t${i}${choix < 0 ? '' : i === choix ? ' choisie' : ' ecartee'}`;
/** Ce qu'il faut faire pendant une question, puis la confirmation */
export const consigne = (choix: number, ici = true): string => (choix >= 0 ? '✓ C’est envoyé' : ici ? 'Touchez votre réponse' : 'Répondez ici ou sur votre téléphone');
/** Après un choix, sur les réponses : la bonne, et la vôtre */
export const repere = (i: number, p: Partie, choix: number): string => `${i === p.bonne ? ' ✓' : ''}${i === choix ? ' (vous)' : ''}`;
export const avecRobots = (p: Partie): boolean => p.joueurs.some((j) => j.avatar === '🤖');
export const COUPURE = 'Connexion perdue, nouvelle tentative…';
/** Ce qui cloche, dit au joueur ; vide : rien */
export const alerte = (p: Partie, moi: { id: string; coupe: boolean }): string => (moi.coupe ? COUPURE : moi.id && !p.animateur ? 'Le grand écran s’est absenté, la partie l’attend.' : '');
/** Les confettis du podium : forme et style de chacun */
export const CONFETTIS = Array.from({ length: 28 }, (_, i) => ({ forme: i % 4, left: `${(i * 37) % 100}%`, animationDelay: `${-((i * 71) % 500) / 100}s`, animationDuration: `${4 + (i % 5) * 0.7}s` }));
