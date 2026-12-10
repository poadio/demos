# Bdthèque

**Français** · [English](#english)

Un catalogue de bandes dessinées et la collection de chacun.

- **Catalogue** (`editeurs`, `auteurs`, `series`, `albums`, `albums_auteurs`) : lisible par tous, visiteurs compris ;
  modifiable par un ADMIN seulement.
- **Collection** (`exemplaires`) : chacun ne voit et ne modifie que les siens (RLS sur `auth.uid()`).
- **Rôles** (`roles`, `users`, `profil`) : un compte créé reçoit GUEST (déclencheur sur `auth.users`) ;
  `public.has_role('ADMIN')` lit le rôle en base, si bien qu'un rôle retiré compte tout de suite.
- **Couvertures** : bucket public `couvertures`, écrit par un ADMIN.
- **Temps réel** : `exemplaires` et `albums` dans la publication.
- **Fonctions** : `hello` (ouverte), `secure` et `user` (compte requis), `avatar` (SVG tiré de l'adresse), `demo`
  (étape de flow), `testflow` (lance le flow).
- **Flow** `helloworld-flow` (déclencheurs manuel et client) et **requête nommée** `recherche_albums`.
- **Données** : `poad/seed.sql` crée, de façon déterministe, 40 éditeurs, 3 000 auteurs, 2 000 séries et environ
  20 000 albums, tous fictifs.

```sh
poad init --from demos/bdtheque
poad start                     # migrations puis seed
poad test                      # règles d'accès (poad/tests/bdtheque.sql)
```

Comptes de test et couvertures (facultatif) : copie `.env.example` en `.env.local`, remplis-le (`poad info` donne
l'URL et la clé anon), puis lance `bash scripts/prepare-local.sh`. Le script crée 50 comptes `@bdtheque.test` et
environ 10 000 exemplaires, donne ADMIN à `admin@bdtheque.test` et envoie 2 000 couvertures. Il vise la base locale
seulement.

---

## English

A comic book catalogue and each user's collection.

- **Catalogue** (`editeurs`, `auteurs`, `series`, `albums`, `albums_auteurs`): readable by everyone, visitors
  included; written by an ADMIN only.
- **Collection** (`exemplaires`): everyone sees and changes their own only (RLS on `auth.uid()`).
- **Roles** (`roles`, `users`, `profil`): a new account gets GUEST (trigger on `auth.users`);
  `public.has_role('ADMIN')` reads the role from the database, so a removed role counts at once.
- **Covers**: public bucket `couvertures`, written by an ADMIN.
- **Realtime**: `exemplaires` and `albums` in the publication.
- **Functions**: `hello` (open), `secure` and `user` (account needed), `avatar` (SVG drawn from the address), `demo`
  (flow step), `testflow` (starts the flow).
- **Flow** `helloworld-flow` (manual and client triggers) and **named query** `recherche_albums`.
- **Data**: `poad/seed.sql` creates, deterministically, 40 publishers, 3,000 authors, 2,000 series and about 20,000
  albums, all fictitious.

```sh
poad init --from demos/bdtheque
poad start                     # migrations, then the seed
poad test                      # access rules (poad/tests/bdtheque.sql)
```

Test accounts and covers (optional): copy `.env.example` to `.env.local`, fill it in (`poad info` gives the URL and the
anon key), then run `bash scripts/prepare-local.sh`. The script creates 50 `@bdtheque.test` accounts and about 10,000
copies, makes `admin@bdtheque.test` an ADMIN and uploads 2,000 covers. It targets the local database only.
