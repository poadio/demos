# Prêts de matériel

**Français** · [English](#english)

L'application construite dans la vidéo « première application » : des voisins se prêtent perceuses, tentes et
appareils à raclette.

![L'application Prêts de matériel](capture.png)

- **Tables** `objets` (nom, catégorie, disponible, propriétaire) et `emprunts` (objet, emprunteur, retour prévu).
- **Règles d'accès (RLS)** : chaque connecté voit tous les objets et tous les emprunts, mais ne crée, ne modifie et ne
  supprime que les siens ; un visiteur sans compte ne voit rien.
- **Connexion par e-mail** : inscription confirmée par un lien (Mailpit en local).
- **Application** « Prêts de matériel » : page Objets (l'accueil) et page Emprunts, chacune avec un tableau, un
  formulaire et un bouton « Nouvel objet » / « Nouvel emprunt ».
- **Temps réel** : un ajout apparaît tout de suite dans les autres fenêtres ouvertes.
- **Données** : `poad/seed.sql` crée deux comptes d'essai, 8 objets et 2 emprunts, tous fictifs.
- **Tests** : `poad/tests/prets.sql` vérifie les règles d'accès.

```sh
mkdir prets && cd prets
poad init --from demos/prets
poad start                     # migrations, puis le seed
poad test                      # règles d'accès
```

Ouvre l'application depuis la console (Applications › Prêts de matériel), puis connecte-toi avec
`alice@prets.test` ou `bruno@prets.test`, mot de passe `prets-demo` (comptes locaux d'essai). Tu peux aussi
créer ton propre compte : l'e-mail de confirmation arrive dans Mailpit (`poad info` en donne l'adresse).

À essayer : ajoute un objet, emprunte celui d'un autre, essaie de modifier l'objet d'un autre (refusé par le RLS),
ouvre deux fenêtres pour voir le temps réel. `poad logs` montre ce qui s'est passé.

---

## English

The app built in the “first application” video: neighbours lend each other drills, tents and raclette sets.

- **Tables** `objets` (name, category, available, owner) and `emprunts` (object, borrower, expected return).
- **Access rules (RLS)**: every signed-in user sees all objects and all loans, but creates, changes and deletes only
  their own; a visitor without an account sees nothing.
- **E-mail sign-in**: sign-up confirmed by a link (Mailpit locally).
- **Application** “Prêts de matériel”: an Objects page (the home page) and a Loans page, each with a table, a form and
  a “Nouvel objet” / “Nouvel emprunt” button.
- **Realtime**: an addition shows up at once in the other open windows.
- **Data**: `poad/seed.sql` creates two test accounts, 8 objects and 2 loans, all fictitious.
- **Tests**: `poad/tests/prets.sql` checks the access rules.

```sh
mkdir prets && cd prets
poad init --from demos/prets
poad start                     # migrations, then the seed
poad test                      # access rules
```

Open the application from the console (Applications › Prêts de matériel), then sign in as `alice@prets.test` or
`bruno@prets.test`, password `prets-demo` (local test accounts). You can also create your own account: the
confirmation e-mail lands in Mailpit (`poad info` gives its address).

Things to try: add an object, borrow someone else's, try to change someone else's object (refused by RLS), open two
windows to see realtime. `poad logs` shows what happened.

License: MIT.
