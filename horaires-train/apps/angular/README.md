# Horaires de train · Angular

L'une des quatre applications de la démo [Horaires de train](../../README.md) : mêmes écrans et mêmes données que les
trois autres, sur le même backend (`../../poad`).

- `src/app/core/stores.ts` : les stores, le même fichier dans les quatre applications. Tout ce qui touche aux données est là.
- `src/app/pages/app/` : les écrans, avec les composants `@poadio/ui-angular`.
- Le reste (connexion, compte, cadre, variables d'environnement, image Docker) vient du starter
  `@poadio/starter-angular` : `poad create mon-projet --template angular` donne le même point de départ, vide.

`bun start` ici lance cette application seule, sur le port 4300 ; `bun run build` la construit.

---

One of the four applications of the [Train times](../../README.md#english) demo (Angular): same screens and data as the
other three, on the same backend. `src/app/core/stores.ts` holds the stores (the same file in all four), `src/app/pages/app/` the screens. The rest
comes from the `@poadio/starter-angular` starter. `bun start` runs this application alone on port 4300.
