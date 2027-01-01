// Le salon « quiz » : LE SERVEUR D'UNE PARTIE. Un écran anime, les autres jouent ; le salon seul connaît les bonnes
// réponses, tient le chronomètre et compte les points. Un navigateur reçoit l'état public et envoie ses choix, rien d'autre.
//
//   attente → salle → lecture → question → reponse → classement → lecture → … → podium
//
// Messages reçus : animer { quiz, cle }, jouer { pseudo, avatar, cle }, robots, lancer, suivant (l'animation), repondre { choix }.
import { PoadRoom, roomClient, roomInfo, roomRefuse, roomSend, type RoomPlayer } from '@poadio/functions';

type Phase = 'attente' | 'salle' | 'lecture' | 'question' | 'reponse' | 'classement' | 'podium';
type Question = { texte: string; choix: string[]; bonne: number; anecdote: string; duree: number };
type Joueur = {
  id: string;
  /** Secret du navigateur : il retrouve son joueur et ses points après un rechargement. Jamais envoyé aux autres. */
  cle: string;
  /** Sa connexion du moment ; null : parti, ou robot */
  ref: string | null;
  robot: boolean;
  pseudo: string;
  avatar: string;
  points: number;
  gain: number;
  serie: number;
  choix: number | null;
};

const LECTURE_MS = 3500;
const AVATARS = ['🦊', '🐙', '🦉', '🐸', '🦁', '🐼', '🦄', '🐝', '🐳', '🦖', '🐧', '🦩'];
const ROBOTS = ['Boulon', 'Pixel', 'Turbo', 'Gadget', 'Vis', 'Ressort'];

// Un processus par partie : ces variables sont celles de CETTE partie
let poad: ReturnType<typeof roomClient>;
let animateur: { cle: string; ref: string | null } | null = null;
let quiz: { id: string; titre: string; emoji: string; theme: string } | null = null;
let questions: Question[] = [];
let phase: Phase = 'attente';
let numero = 0;
let fin = 0;
let reste = 0;
let prochainId = 1;
const joueurs: Joueur[] = [];
let plans: { joueur: Joueur; a: number; choix: number }[] = [];

const texte = (v: unknown, max: number): string => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, max) : '');
const present = (j: Joueur): boolean => j.robot || j.ref !== null;

export default class Quiz extends PoadRoom {
  constructor(ctx: any, env: Record<string, string>) {
    super(ctx, env);
    poad ??= roomClient(env);
  }

  /** L'état public, envoyé à tous dès qu'il change. La bonne réponse n'y entre qu'une fois la question finie. */
  protected override syncState() {
    const q = questions[numero - 1];
    const finie = phase === 'reponse' || phase === 'classement' || phase === 'podium';
    return {
      phase,
      quiz,
      animateur: animateur?.ref != null,
      numero,
      total: questions.length,
      question: q && phase !== 'podium' ? { texte: q.texte, choix: phase === 'lecture' ? [] : q.choix } : null,
      duree: q ? q.duree * 1000 : 0,
      reste,
      bonne: q && finie ? q.bonne : null,
      anecdote: q && finie ? q.anecdote : '',
      repartition: q && finie ? q.choix.map((_, i) => joueurs.filter((j) => j.choix === i).length) : null,
      joueurs: [...joueurs]
        .filter((j) => phase !== 'salle' || present(j))
        .sort((a, b) => (phase === 'salle' ? 0 : b.points - a.points) || Number(a.id) - Number(b.id))
        // Pendant la question, on voit QUI a répondu, jamais quoi ni avec quels points
        .map((j) => ({ id: j.id, pseudo: j.pseudo, avatar: j.avatar, points: j.points, gain: finie ? j.gain : 0, serie: j.serie, repondu: j.choix !== null, present: present(j) })),
    };
  }

  override async onMessage(player: RoomPlayer, message: { type: string; data: any }, ws: WebSocket) {
    const refuser = (motif: string) => roomRefuse(ws, motif, message.type);
    const d = message.data ?? {};
    const anime = animateur !== null && animateur.ref === player.ref;
    switch (message.type) {
      case 'animer': {
        const cle = texte(d.cle, 64);
        if (!cle) return refuser('Il manque la clé de l’écran d’animation.');
        if (animateur) {
          // Même écran rechargé : il reprend la main. Un autre : refusé.
          if (animateur.cle !== cle) return refuser('Cette partie a déjà son écran d’animation.');
          animateur.ref = player.ref;
          const joueur = joueurs.find((j) => !j.robot && j.cle === cle);
          if (joueur) joueur.ref = player.ref;
          return this.accueillir(player.ref, 'animateur', joueur?.choix ?? null);
        }
        const { data: choisi } = await poad.from('quiz').find({ where: { id: texte(d.quiz, 41) }, limit: 1 });
        if (!choisi?.length) return refuser('Ce quiz n’existe pas.');
        const { data, error } = await poad.from('questions').find({ where: { quiz_id: choisi[0].id }, order: 'ordre', limit: 50 });
        if (error || !data?.length) return refuser('Les questions de ce quiz sont introuvables.');
        const { id, titre, emoji, theme } = choisi[0];
        quiz = { id, titre, emoji, theme };
        questions = data as unknown as Question[];
        animateur = { cle, ref: player.ref };
        phase = 'salle';
        return this.accueillir(player.ref, 'animateur', null);
      }

      case 'jouer': {
        if (!animateur) return refuser('Aucune partie n’a ce code.');
        const cle = texte(d.cle, 64);
        if (!cle) return refuser('Il manque la clé du joueur.');
        let moi = joueurs.find((j) => !j.robot && j.cle === cle);
        if (!moi) {
          const pseudo = texte(d.pseudo, 14);
          if (!pseudo) return refuser('Choisissez un pseudo.');
          if (joueurs.some((j) => j.pseudo.toLocaleLowerCase('fr') === pseudo.toLocaleLowerCase('fr') && present(j))) return refuser('Ce pseudo est déjà pris.');
          if (phase === 'podium') return refuser('Cette partie est terminée.');
          moi = this.ajouter({ cle, pseudo, avatar: AVATARS.includes(d.avatar) ? d.avatar : AVATARS[0]!, ref: player.ref });
        }
        moi.ref = player.ref;
        return this.accueillir(player.ref, moi.id, moi.choix);
      }

      case 'repondre': {
        // L'écran d'animation peut toujours répondre : son premier clic l'inscrit comme joueur
        const moi = joueurs.find((j) => j.ref === player.ref) ?? (anime && phase === 'question' ? this.inscrireAnimateur() : undefined);
        const choix = Number(d.choix);
        if (!moi) return refuser('Rejoignez d’abord la partie.');
        if (phase !== 'question' || Date.now() > fin) return refuser('Trop tard !');
        if (moi.choix !== null) return refuser('Votre réponse est déjà partie.');
        if (!Number.isInteger(choix) || choix < 0 || choix > 3) return refuser('Ce choix n’existe pas.');
        this.repondre(moi, choix);
        return this.finSiComplet();
      }

      case 'robots':
        if (!anime || phase !== 'salle') return refuser('Les robots entrent avant le début, à la demande de l’animation.');
        for (const pseudo of ROBOTS) {
          if (!joueurs.some((j) => j.pseudo === pseudo)) this.ajouter({ cle: '', pseudo, avatar: '🤖', ref: null, robot: true });
        }
        return;

      case 'lancer':
        if (!anime) return refuser('Seul l’écran d’animation lance la partie.');
        if (phase !== 'salle') return;
        for (let i = joueurs.length - 1; i >= 0; i--) if (!present(joueurs[i]!)) joueurs.splice(i, 1);
        // Seul, ou seulement des robots : l'écran d'animation joue, la question attend alors sa réponse
        if (joueurs.every((j) => j.robot)) this.inscrireAnimateur();
        console.log(`partie lancée : ${quiz!.id}, ${joueurs.length} joueurs`);
        return this.poser(1);

      case 'suivant':
        if (!anime) return refuser('Seul l’écran d’animation fait avancer la partie.');
        if (phase === 'question') return this.reveler();
        if (phase === 'reponse') {
          if (numero >= questions.length) return this.terminer();
          phase = 'classement';
          return;
        }
        if (phase === 'classement') return this.poser(numero + 1);
        return;

      default:
        return super.onMessage(player, message, ws);
    }
  }

  override onTimer(nom: string) {
    if (nom === 'lecture') {
      this.stopTimer('lecture');
      const q = questions[numero - 1]!;
      phase = 'question';
      reste = q.duree * 1000;
      fin = Date.now() + reste;
      this.startTimer('fin', reste);
      // Les robots : chacun son moment, et raison deux fois sur trois
      plans = joueurs
        .filter((j) => j.robot)
        .map((joueur) => ({ joueur, a: Date.now() + 1500 + Math.random() * 7000, choix: Math.random() < 0.66 ? q.bonne : Math.floor(Math.random() * 4) }));
      if (plans.length) this.startTimer('robots', 200);
    } else if (nom === 'fin') {
      this.reveler();
    } else if (nom === 'robots' && phase === 'question') {
      for (const p of plans) if (p.joueur.choix === null && p.a <= Date.now()) this.repondre(p.joueur, p.choix);
      this.finSiComplet();
    }
  }

  onLeave(player: RoomPlayer) {
    if (animateur?.ref === player.ref) animateur.ref = null;
    const parti = joueurs.find((j) => j.ref === player.ref);
    if (!parti) return;
    parti.ref = null;
    this.finSiComplet();
  }

  /** Dit à un écran qui il est, et le temps qui reste vraiment s'il arrive en pleine question */
  private accueillir(ref: string, id: string, choix: number | null) {
    if (phase === 'question') reste = Math.max(0, fin - Date.now());
    roomSend(ref, 'bienvenue', { id, choix });
  }

  private inscrireAnimateur(): Joueur {
    return this.ajouter({ cle: animateur!.cle, pseudo: 'Animateur', avatar: '🎤', ref: animateur!.ref });
  }

  private ajouter(j: Pick<Joueur, 'cle' | 'pseudo' | 'avatar' | 'ref'> & { robot?: boolean }): Joueur {
    const nouveau: Joueur = { robot: false, ...j, id: String(prochainId++), points: 0, gain: 0, serie: 0, choix: null };
    joueurs.push(nouveau);
    return nouveau;
  }

  /** La question n : son texte seul, le temps de la lire, puis les réponses */
  private poser(n: number) {
    numero = n;
    phase = 'lecture';
    for (const j of joueurs) Object.assign(j, { choix: null, gain: 0 });
    this.startTimer('lecture', LECTURE_MS);
  }

  /** Juste : 500 points, jusqu'à 500 de plus pour la vitesse, et 50 par bonne réponse d'affilée (250 au plus) */
  private repondre(j: Joueur, choix: number) {
    const q = questions[numero - 1]!;
    j.choix = choix;
    if (choix === q.bonne) j.gain = 500 + Math.round((500 * Math.max(0, fin - Date.now())) / (q.duree * 1000)) + Math.min(j.serie, 5) * 50;
  }

  private finSiComplet() {
    const actifs = joueurs.filter(present);
    if (phase === 'question' && actifs.length && actifs.every((j) => j.choix !== null)) this.reveler();
  }

  private reveler() {
    if (phase !== 'question') return;
    this.stopTimer('fin');
    this.stopTimer('robots');
    const bonne = questions[numero - 1]!.bonne;
    for (const j of joueurs) {
      j.points += j.gain;
      j.serie = j.choix === bonne ? j.serie + 1 : 0;
    }
    reste = 0;
    phase = 'reponse';
  }

  /** Le podium, gardé en base s'il y avait au moins une personne : la règle d'accès n'accepte que ce salon */
  private async terminer() {
    phase = 'podium';
    const personnes = joueurs.filter((j) => !j.robot).length;
    if (!personnes || !quiz) return;
    console.log(`partie terminée : ${quiz.id}, ${personnes} personnes`);
    const podium = [...joueurs].sort((a, b) => b.points - a.points).slice(0, 3).map(({ pseudo, avatar, points }) => ({ pseudo, avatar, points }));
    const { error } = await poad.from('parties').create({ code: roomInfo().id, quiz_id: quiz.id, joueurs: personnes, podium } as never);
    if (error) console.error(`podium pas enregistré : ${error.message}`);
  }
}
