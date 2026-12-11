-- Emprunts : qui emprunte quel objet, jusqu'à quand (emprunteur = l'auteur de la ligne, posé d'office).

create table "public"."emprunts" (
  id uuid primary key default gen_random_uuid(),
  "objet_id" uuid not null references "public"."objets" ("id") on delete restrict,
  "emprunteur" uuid default auth.uid() references auth.users (id) on delete cascade,
  "retour_prevu" date
);
alter table "public"."emprunts" enable row level security;
create index on "public"."emprunts" ("objet_id");
create index on "public"."emprunts" ("emprunteur");
comment on column "public"."emprunts"."objet_id" is '@poad {"type":"link","label":"objet","display":"nom"}';
