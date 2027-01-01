# Support client

**Français** · [English](#english)

Un client écrit. L'IA trie la demande et prépare une réponse. Un humain la relit, la corrige, et l'envoie. **Un seul
backend, quatre applications identiques** : Angular, Next.js, Nuxt et sans framework.

![L'équipe relit la réponse préparée](equipe.png)

```sh
mkdir support && cd support
poad init --from demos/support
bun start                      # le backend, puis les quatre applications
```

| Application | Adresse | La lancer seule |
|---|---|---|
| Angular | http://localhost:4300 | `bun run start:angular` |
| Next.js | http://localhost:3300 | `bun run start:next` |
| Nuxt | http://localhost:3400 | `bun run start:nuxt` |
| Sans framework | http://localhost:5300 | `bun run start:vanilla` |

Il faut Docker, [bun](https://bun.sh) et le CLI (`npm install -g poad`), engine 0.94.1 au moins.

À essayer : ouvre deux fenêtres, dont une privée. Dans la première, entre avec `lea@support.test` et écris une demande ;
dans la seconde, avec `sam@support.test`, relis la réponse et envoie-la. Elle arrive chez Léa sans recharger. Mot de
passe des deux comptes : `support-demo`. `marc@support.test` est un autre client : il ne voit rien des demandes de Léa.

## Avec ou sans IA

Sans clé, la démo marche quand même : un tri par mots choisit un article de la base de connaissances, et le brouillon
porte l'étiquette **Exemple, sans IA**. Pour de vraies réponses :

```sh
poad ai login anthropic        # ou openai, mistral, gemini : change alors default_provider dans poad/config.toml
```

La clé reste dans le coffre du projet ; aucune application ne la voit. Chaque message d'un client lance un appel : avant
une mise en ligne, fixe un plafond avec `monthly_budget_usd` (section `[ai]` de `poad/config.toml`).

## Ce qu'il y a dedans

```
poad/                           un seul backend
  migrations/                   tickets, messages, brouillons, articles, règles d'accès
  flows/preparer-reponse.json   un message arrive : trier, préparer un brouillon
  flows/envoyer-reponse.json    une réponse est validée : l'e-mail part
  functions/_callable/support.ts   l'appel à l'IA, et le contrôle de ce qu'elle rend
  tests/                        les règles d'accès (poad test)
scripts/parcours.mjs            tout le parcours, sans navigateur (bun run parcours)
apps/angular  apps/next  apps/nuxt  apps/vanilla
```

- **L'IA propose, un humain décide** : elle trie le ticket et dépose un brouillon. Seule la validation d'un agent crée
  le message que le client lit. Un nouveau message écarte le brouillon précédent.
- **Le client ne voit jamais le brouillon** : ce sont les règles d'accès de la base (RLS) qui le disent, pas l'écran.
- **On ne croit pas l'IA sur parole** : catégorie et priorité viennent d'une liste fermée, et un article cité doit exister.
- **Tout arrive en direct** : les stores suivent les tables, sans une ligne de WebSocket dans les applications.
- **Les stores et le dessin** sont écrits une fois : `stores.ts` et `support.css` sont les mêmes fichiers dans les quatre
  applications (`node scripts/copier.mjs` les recopie).

```sh
poad test                      # les règles d'accès
bun run parcours               # un client écrit, un agent valide, le client lit
poad logs flows                # chaque réponse préparée, chaque e-mail parti
```

En local, aucun e-mail ne sort : ils tombent dans la boîte de test du projet (`poad start` en donne l’adresse, ligne Mailpit).

Le code est sous licence MIT. Roulibre, son magasin et ses clients sont inventés.

---

## English

A customer writes. AI sorts the request and drafts an answer. A human reviews it, edits it, and sends it. **One backend,
four identical applications**: Angular, Next.js, Nuxt and no framework. The screens are in French.

```sh
mkdir support && cd support
poad init --from demos/support
bun start                      # the backend, then the four applications
```

Angular runs on port 4300, Next.js on 3300, Nuxt on 3400, the framework-free one on 5300 (`bun run start:next` runs a
single one). You need Docker, [bun](https://bun.sh) and the CLI (`npm install -g poad`), engine 0.94.1 or later. To try
it: sign in as `lea@support.test` (customer) in one window and as `sam@support.test` (team) in a private one, password
`support-demo`.

Without an AI key the demo still works: a word match picks a knowledge base article, and the draft is labelled
**Exemple, sans IA** (example, no AI). For real drafts, run `poad ai login anthropic`; the key stays in the project's vault.
Every customer message makes one call: set `monthly_budget_usd` under `[ai]` in `poad/config.toml` before going online.

- **AI proposes, a human decides**: it sorts the ticket and leaves a draft. Only an agent's approval creates the message the
  customer reads. A new message discards the previous draft.
- **The customer never sees the draft**: access rules (RLS) enforce it, not the screen.
- **AI output is checked**: category and priority come from a closed list, and a cited article must exist.
- **Everything is live**: stores follow the tables, without a line of WebSocket code in the applications.
- **Stores and design** are written once: `stores.ts` and `support.css` are the same files in all four applications.

`poad test` checks the access rules, `bun run parcours` plays the whole path, `poad logs flows` shows every draft and
e-mail. Locally no e-mail leaves your computer: they land in the project's test inbox (`poad start` shows its address, Mailpit line).

The code is MIT. Roulibre, its shop and its customers are fictional.
