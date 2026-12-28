# Horaires de train · Next.js

L'une des quatre applications de la démo [Horaires de train](../../README.md) : mêmes écrans et mêmes données que les
trois autres, sur le même backend (`../../poad`).

- `src/core/stores.ts` : les stores, le même fichier dans les quatre applications. Tout ce qui touche aux données est là.
- `src/app/app/` : les écrans, avec les composants `@poadio/ui-react`.
- Le reste (connexion, compte, cadre, variables d'environnement, image Docker) vient du starter
  `@poadio/starter-next` : `poad create mon-projet --template next` donne le même point de départ, vide.

`bun start` ici lance cette application seule, sur le port 3300 ; `bun run build` la construit.

---

One of the four applications of the [Train times](../../README.md#english) demo (Next.js): same screens and data as the
other three, on the same backend. `src/core/stores.ts` holds the stores (the same file in all four), `src/app/app/` the screens. The rest
comes from the `@poadio/starter-next` starter. `bun start` runs this application alone on port 3300.
