# Quiz en direct · Nuxt

L'une des quatre applications de la démo [Quiz en direct](../../README.md) : mêmes écrans et même partie que les trois
autres, sur le même backend (`../../poad`).

- `app/core/stores.ts` : les stores et tout ce qui parle au salon, le même fichier dans les quatre applications.
- `app/assets/css/quiz.css` : le dessin, lui aussi commun.
- `app/components/` : les trois écrans (accueil, grand écran, téléphone), avec les composants `@poadio/ui-vue`.
- Le reste (variables d'environnement, journaux, image Docker) vient du starter `@poadio/starter-nuxt`.

`bun start` ici lance cette application seule, sur le port 3400 ; `bun run build` la construit.

---

One of the four applications of the [Live quiz](../../README.md#english) demo (Nuxt): same screens and same game as the
other three, on the same backend. `app/core/stores.ts` holds the stores and `app/assets/css/quiz.css` the design (the same files in all
four), `app/components/` the screens. `bun start` runs this application alone on port 3400.
