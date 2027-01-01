# Quiz en direct · Angular

L'une des quatre applications de la démo [Quiz en direct](../../README.md) : mêmes écrans et même partie que les trois
autres, sur le même backend (`../../poad`).

- `src/app/core/stores.ts` : les stores et tout ce qui parle au salon, le même fichier dans les quatre applications.
- `src/quiz.css` : le dessin, lui aussi commun.
- `src/app/pages/` : les trois écrans (accueil, grand écran, téléphone), avec les composants `@poadio/ui-angular`.
- Le reste (variables d'environnement, journaux, image Docker) vient du starter `@poadio/starter-angular`.

`bun start` ici lance cette application seule, sur le port 4300 ; `bun run build` la construit.

---

One of the four applications of the [Live quiz](../../README.md#english) demo (Angular): same screens and same game as the
other three, on the same backend. `src/app/core/stores.ts` holds the stores and `src/quiz.css` the design (the same files in all
four), `src/app/pages/` the screens. `bun start` runs this application alone on port 4300.
