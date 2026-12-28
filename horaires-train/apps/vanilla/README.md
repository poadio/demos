# Horaires de train · sans framework

L'une des quatre applications de la démo [Horaires de train](../../README.md) : mêmes écrans et mêmes données que les
trois autres, sur le même backend (`../../poad`).

- `src/core/stores.ts` : les stores, le même fichier dans les quatre applications. Tout ce qui touche aux données est là.
- `src/pages/app.ts` : les écrans, avec les composants `@poadio/ui-elements`.
- Le reste (connexion, compte, cadre, variables d'environnement, image Docker) vient du starter
  `@poadio/starter-vanilla` : `poad create mon-projet --template vanilla` donne le même point de départ, vide.

`bun start` ici lance cette application seule, sur le port 5300 ; `bun run build` la construit.

---

One of the four applications of the [Train times](../../README.md#english) demo (no framework): same screens and data as the
other three, on the same backend. `src/core/stores.ts` holds the stores (the same file in all four), `src/pages/app.ts` the screens. The rest
comes from the `@poadio/starter-vanilla` starter. `bun start` runs this application alone on port 5300.
