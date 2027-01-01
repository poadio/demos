# Quiz en direct

**Français** · [English](#english)

Une question sur le grand écran, quatre formes sur chaque téléphone, et le podium à la fin. **Un seul backend, quatre
applications identiques** : Angular, Next.js, Nuxt et sans framework.

![La question sur le grand écran](question.png)

```sh
mkdir quiz && cd quiz
poad init --from demos/quiz
bun start                      # le backend, puis les quatre applications
```

| Application | Adresse | La lancer seule |
|---|---|---|
| Angular | http://localhost:4300 | `bun run start:angular` |
| Next.js | http://localhost:3300 | `bun run start:next` |
| Nuxt | http://localhost:3400 | `bun run start:nuxt` |
| Sans framework | http://localhost:5300 | `bun run start:vanilla` |

Il faut Docker, [bun](https://bun.sh) et le CLI (`npm install -g poad`), engine 0.94.0 au moins. Aucun compte à créer.

À essayer seul : anime un quiz, clique **Ajouter des robots** puis **Commencer**, et réponds sur le grand écran. Ou ouvre
l'adresse affichée sous le QR code dans un deuxième onglet, qui fait le téléphone. Ou anime avec une application et joue avec une autre : c'est la même partie.

![Le podium](podium.png)

## Ce qu'il y a dedans

```
poad/                           un seul backend
  rooms/quiz/index.ts           le salon : le petit serveur qui tient une partie
  migrations/                   quatre quiz de huit questions, podiums, règles d'accès
  tests/                        les règles d'accès (poad test)
scripts/partie.mjs              une partie entière jouée sans navigateur (bun run partie)
apps/angular  apps/next  apps/nuxt  apps/vanilla
```

- **Un salon par partie** : `poad/rooms/quiz/index.ts` tient le chronomètre, les points et l'étape en cours. Tous les
  écrans reçoivent son état, sans une ligne de WebSocket dans les applications.
- **On ne triche pas** : la bonne réponse n'arrive dans un navigateur qu'une fois la question finie. Les règles d'accès
  (RLS) interdisent à tout joueur de lire la table des questions ; seul le salon le peut, et lui seul écrit un podium.
- **Recharger ne fait rien perdre** : un joueur retrouve ses points, le grand écran reprend la partie là où elle est.
- **Les stores et le dessin** sont écrits une fois : `stores.ts` et `quiz.css` sont les mêmes fichiers dans les quatre
  applications (`node scripts/copier.mjs` les recopie). Compare ensuite les écrans : seule l'écriture du framework change.

Ajouter un quiz : une ligne dans `quiz`, ses questions dans `questions` (une migration, ou la console).

```sh
poad test                      # les règles d'accès
bun run partie                 # une partie entière sur le vrai salon
poad logs rooms                # les parties lancées, terminées, qui entre et qui sort
```

## Limites

- **Jouer avec de vrais téléphones** demande un projet en ligne : en local, le backend n'écoute que ton ordinateur, et
  le QR code mène à `localhost`. Sur la même machine, un deuxième onglet fait le téléphone.
- Cent joueurs par partie (`max_players` dans `room.toml`).
- Une partie vit en mémoire : si tout le monde part plus d'une minute, elle s'arrête. Seul le podium est gardé.

Le code est sous licence MIT. Police : Bricolage Grotesque, sous licence SIL OFL 1.1 (`public/fonts/LICENSE`).

---

## English

A question on the big screen, four shapes on every phone, and a podium at the end. **One backend, four identical
applications**: Angular, Next.js, Nuxt and no framework. The screens are in French.

```sh
mkdir quiz && cd quiz
poad init --from demos/quiz
bun start                      # the backend, then the four applications
```

Angular runs on port 4300, Next.js on 3300, Nuxt on 3400, the framework-free one on 5300 (`bun run start:next` runs a
single one). You need Docker, [bun](https://bun.sh) and the CLI (`npm install -g poad`), engine 0.94.0 or later. No
account needed. To try it alone: host a quiz, click **Ajouter des robots** (add robots), then **Commencer** (start),
and answer on the big screen; or open the address under the QR code in a second tab.

- **One room per game**: `poad/rooms/quiz/index.ts` holds the timer, the scores and the current step. Every screen gets
  its state, without a line of WebSocket code in the applications.
- **No cheating**: the right answer only reaches a browser once the question is over. Access rules (RLS) keep players
  from reading the questions table; only the room can, and only the room writes a podium.
- **Reloading loses nothing**: a player gets their score back, the big screen picks the game up where it is.
- **Stores and design** are written once: `stores.ts` and `quiz.css` are the same files in all four applications.

`poad test` checks the access rules, `bun run partie` plays a whole game against the real room, `poad logs rooms` shows
the games. **Playing with real phones needs a hosted project**: locally, the backend only listens to your computer and
the QR code leads to `localhost`. A game takes up to a hundred players and lives in memory; only the podium is kept.

The code is MIT. Typeface: Bricolage Grotesque, SIL OFL 1.1 (`public/fonts/LICENSE`).
