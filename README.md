# poadio/demos

**Français** · [English](#english)

Des projets poad complets, à cloner pour partir de quelque chose qui marche : schéma, règles d'accès (RLS), données
d'exemple, fonctions, flows, tests.

```sh
mkdir ma-bdtheque && cd ma-bdtheque
poad init --from demos/bdtheque
poad start
```

`poad init --from` lit [`index.json`](index.json), vérifie que l'engine proposé par ton CLI est assez récent
(`min_engine`), puis copie la démo. Ports, identifiant du projet et clés sont neufs : une démo n'apporte jamais de
secret (ni `secrets.toml`, ni `.env`). Les étapes sont écrites dans le puits de logs (`poad logs cli event=demo_cloned`).

| Démo | Contenu |
|---|---|
| [`bdtheque`](bdtheque) | Catalogue de bandes dessinées (~20 000 albums) en lecture publique, collection de chacun sous RLS, couvertures dans un bucket public, six fonctions, un flow, une requête nommée, des tests pgTAP |
| [`prets`](prets) | Prêts de matériel entre voisins, l'application de la vidéo « première application » : objets et emprunts, chacun voit tout et ne modifie que ses lignes (RLS), connexion par e-mail, une application (tableau, formulaire, temps réel), deux comptes d'essai |
| [`horaires-train`](horaires-train) | Les trains de la SNCF en direct : départs et arrivées, carte des retards, trains suivis (RLS). Un backend (flux de données ouvertes, temps réel) et **quatre applications identiques** : Angular, Next.js, Nuxt, sans framework. Données ODbL |
| [`quiz`](quiz) | Un quiz en direct : le grand écran anime, les téléphones répondent, le podium tombe. Un salon temps réel tient la partie et garde les bonnes réponses côté serveur. **Quatre applications identiques** : Angular, Next.js, Nuxt, sans framework |
| [`support`](support) | Le support client : un client écrit, l'IA prépare une réponse, un humain la relit et l'envoie. Flows, IA, e-mail, et un brouillon que le client ne voit jamais. **Quatre applications identiques** : Angular, Next.js, Nuxt, sans framework |

Pour **insérer un morceau** dans un projet existant (une page d'application, un exemple SQL, un modèle de flow), voir
plutôt [`poadio/templates`](https://github.com/poadio/templates), proposé directement par la console et le MCP.

### Ajouter une démo

Un PR, avec un dossier `<id>/` qui contient `poad/` (migrations, seed, fonctions, flows, tests…), un `demo.json`
(réglages à fusionner dans `config.toml`, lignes affichées après le clonage) et sa ligne dans `index.json`. Ses
applications éventuelles vont dans `apps/<nom>/`, comme avec `poad create`.

Règles :

- **dépôt public** : aucun secret, aucune clé, aucun jeton, aucun `.env`, aucune référence de projet hébergé, aucune
  donnée personnelle réelle ; seulement des données d'exemple fictives (adresses en `.test` ou `.example`) ;
- jamais `poad/config.toml` ni `poad/secrets.toml` : `poad init` les écrit ;
- la CI vérifie la structure, cherche des secrets, puis clone chaque démo avec `poad init --from`, la démarre sur un
  vrai engine et lance `poad test`.

Licence : MIT. Les données d'une démo peuvent avoir la leur, dite dans son README.

---

## English

Complete poad projects, to clone and start from something that works: schema, access rules (RLS), sample data,
functions, flows, tests.

```sh
mkdir my-library && cd my-library
poad init --from demos/bdtheque
poad start
```

`poad init --from` reads [`index.json`](index.json), checks that the engine your CLI proposes is recent enough
(`min_engine`), then copies the demo. Ports, project id and keys are new: a demo never brings a secret (no
`secrets.toml`, no `.env`). The steps go to the log sink (`poad logs cli event=demo_cloned`).

| Demo | Content |
|---|---|
| [`bdtheque`](bdtheque) | Comic book catalogue (~20,000 albums) readable by everyone, each user's collection under RLS, covers in a public bucket, six functions, a flow, a named query, pgTAP tests |
| [`prets`](prets) | Lending between neighbours, the app from the “first application” video: objects and loans, everyone sees everything and changes only their own rows (RLS), e-mail sign-in, an application (table, form, realtime), two test accounts |
| [`horaires-train`](horaires-train) | French trains, live: departures and arrivals, map of delays, followed trains (RLS). One backend (open data stream, realtime) and **four identical applications**: Angular, Next.js, Nuxt, no framework. ODbL data |
| [`quiz`](quiz) | A live quiz: the big screen hosts, phones answer, the podium drops. A realtime room runs the game and keeps the right answers on the server. **Four identical applications**: Angular, Next.js, Nuxt, no framework |
| [`support`](support) | Customer support: a customer writes, AI drafts an answer, a human reviews and sends it. Flows, AI, e-mail, and a draft the customer never sees. **Four identical applications**: Angular, Next.js, Nuxt, no framework |

To **insert a piece** in an existing project (an application page, a SQL example, a flow model), see
[`poadio/templates`](https://github.com/poadio/templates) instead, offered by the console and the MCP.

### Adding a demo

A PR with a `<id>/` folder holding `poad/` (migrations, seed, functions, flows, tests…), a `demo.json` (settings merged
into `config.toml`, lines shown after cloning) and its entry in `index.json`. Its applications, if any, go in
`apps/<name>/`, as with `poad create`.

Rules:

- **public repository**: no secret, key, token, `.env`, hosted project reference or real personal data; fictitious
  sample data only (`.test` or `.example` addresses);
- never `poad/config.toml` nor `poad/secrets.toml`: `poad init` writes them;
- CI checks the structure, scans for secrets, then clones each demo with `poad init --from`, starts it on a real engine
  and runs `poad test`.

License: MIT. A demo's data may carry its own, stated in its README.
