# Horaires de train · Nuxt (Vue)

L'une des quatre applications de la démo [Horaires de train](../../README.md) : mêmes écrans et mêmes données que les
trois autres, sur le même backend (`../../poad`).

- `app/core/stores.ts` : les stores, le même fichier dans les quatre applications. Tout ce qui touche aux données est là.
- `app/components/trains/` : les écrans, avec les composants `@poadio/ui-vue`.
- Le reste (connexion, compte, cadre, variables d'environnement, image Docker) vient du starter
  `@poadio/starter-nuxt` : `poad create mon-projet --template nuxt` donne le même point de départ, vide.

`bun start` ici lance cette application seule, sur le port 3400 ; `bun run build` la construit.

---

One of the four applications of the [Train times](../../README.md#english) demo (Nuxt (Vue)): same screens and data as the
other three, on the same backend. `app/core/stores.ts` holds the stores (the same file in all four), `app/components/trains/` the screens. The rest
comes from the `@poadio/starter-nuxt` starter. `bun start` runs this application alone on port 3400.
