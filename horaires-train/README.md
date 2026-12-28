# Horaires de train

**Français** · [English](#english)

Les trains de la SNCF en direct : les départs et les arrivées de chaque gare, une carte des retards, et les trains que
tu suis. **Un seul backend, quatre applications identiques** : Angular, Next.js, Nuxt et sans framework.

![La carte des retards](capture.png)

```sh
mkdir horaires-train && cd horaires-train
poad init --from demos/horaires-train
bun start                      # le backend, puis les quatre applications
```

| Application | Adresse | La lancer seule |
|---|---|---|
| Angular | http://localhost:4300 | `bun run start:angular` |
| Next.js | http://localhost:3300 | `bun run start:next` |
| Nuxt | http://localhost:3400 | `bun run start:nuxt` |
| Sans framework | http://localhost:5300 | `bun run start:vanilla` |

Il faut Docker, [bun](https://bun.sh) et le CLI (`npm install -g poad`), engine 0.94.0 au moins. Les horaires arrivent
dans la minute qui suit le premier démarrage. Pour suivre un train, connecte-toi avec `alice@trains.test`, mot de passe
`trains-demo` (compte local d'essai).

À essayer : ouvre la même gare dans deux applications, et regarde les retards changer dans les deux sans recharger.

![Les départs d'une gare](departs.png)

## Ce qu'il y a dedans

```
poad/                           un seul backend
  connections/                  l'adresse des données ouvertes, sans clé
  streams/sncf-horaires.yaml    le flux : relu toutes les 30 secondes, écrit dans la table passages
  migrations/                   gares, trains, passages, trains suivis, règles d'accès
  tests/                        13 vérifications (poad test)
apps/angular  apps/next  apps/nuxt  apps/vanilla
```

- **Aucun code pour lire le flux** : `poad/streams/sncf-horaires.yaml` décrit l'adresse, le format et les colonnes.
- **La base fait le tri** : des déclencheurs calculent le retard, la destination et l'état de chaque gare.
- **Le direct** : chaque store suit sa table, et l'écran change quand la base change.
- **Règles d'accès (RLS)** : tout le monde lit les horaires ; chacun ne voit et ne modifie que ses trains suivis.
- **Les stores** sont écrits une fois, dans un fichier `stores.ts` identique dans les quatre applications. Compare
  ensuite les écrans d'une application à l'autre : seule l'écriture du framework change.

```sh
poad test                      # règles d'accès et calculs
poad logs streams              # chaque lecture du flux
poad logs angular              # les journaux d'une application
```

## Limites

- Le flux ne contient que les trains suivis par la SNCF en ce moment et dans les heures qui viennent : une petite gare
  peut être vide, surtout la nuit.
- La carte montre au plus 1 000 gares à la fois, les plus actives de la zone affichée : zoome pour voir les autres.
- Ce n'est pas un service d'information voyageurs : pour prendre un train, consulte la SNCF.

## Données et licence

Horaires en temps réel (GTFS-RT) et liste des gares : SNCF, publiés sur
[transport.data.gouv.fr](https://transport.data.gouv.fr), sous licence
[ODbL](https://opendatacommons.org/licenses/odbl/). Garde cette mention si tu publies une application qui les utilise ;
une base dérivée de ces données se partage sous la même licence. Fond de carte : © contributeurs OpenStreetMap.
Le code de la démo est sous licence MIT.

---

## English

French railway trains, live: departures and arrivals for every station, a map of delays, and the trains you follow.
**One backend, four identical applications**: Angular, Next.js, Nuxt and no framework. The screens are in French.

```sh
mkdir horaires-train && cd horaires-train
poad init --from demos/horaires-train
bun start                      # the backend, then the four applications
```

Angular runs on port 4300, Next.js on 3300, Nuxt on 3400, the framework-free one on 5300 (`bun run start:next` runs a
single one). You need Docker, [bun](https://bun.sh) and the CLI (`npm install -g poad`), engine 0.94.0 or later. Times
arrive within a minute of the first start. To follow a train, sign in as `alice@trains.test`, password `trains-demo`
(local test account).

- **No code to read the feed**: `poad/streams/sncf-horaires.yaml` describes its address, format and columns.
- **The database does the work**: triggers compute each delay, each destination and the state of each station.
- **Live**: each store follows its table, and the screen changes when the database does.
- **Access rules (RLS)**: everyone reads the times; you only see and change the trains you follow.
- **The stores** are written once, in a `stores.ts` file that is the same in all four applications.

`poad test` runs 13 checks, `poad logs streams` shows each read of the feed. The feed only holds trains currently
tracked, and the map shows at most 1,000 stations at a time (zoom in for the others). This is not a passenger
information service.

**Data**: live times (GTFS-RT) and stations by SNCF, published on
[transport.data.gouv.fr](https://transport.data.gouv.fr) under the
[ODbL](https://opendatacommons.org/licenses/odbl/) licence; keep this notice if you publish an application that uses
them, and share derived databases under the same licence. Base map: © OpenStreetMap contributors. The code is MIT.
