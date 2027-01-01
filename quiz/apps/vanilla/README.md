# Quiz en direct · sans framework

L'une des quatre applications de la démo [Quiz en direct](../../README.md) : mêmes écrans et même partie que les trois
autres, sur le même backend (`../../poad`).

- `src/core/stores.ts` : les stores et tout ce qui parle au salon, le même fichier dans les quatre applications.
- `src/styles/quiz.css` : le dessin, lui aussi commun.
- `src/pages/` : les trois écrans (accueil, grand écran, téléphone), avec les composants `@poadio/ui-elements`.
- Le reste (variables d'environnement, journaux, image Docker) vient du starter `@poadio/starter-vanilla`.

`bun start` ici lance cette application seule, sur le port 5300 ; `bun run build` la construit.

---

One of the four applications of the [Live quiz](../../README.md#english) demo (no framework): same screens and same game as the
other three, on the same backend. `src/core/stores.ts` holds the stores and `src/styles/quiz.css` the design (the same files in all
four), `src/pages/` the screens. `bun start` runs this application alone on port 5300.
