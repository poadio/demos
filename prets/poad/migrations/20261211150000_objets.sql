-- Objets à prêter : chacun propose les siens (proprietaire = l'auteur de la ligne, posé d'office).

create table "public"."objets" (
  id uuid primary key default gen_random_uuid(),
  "nom" text not null,
  "categorie" text check ("categorie" in ('Outillage', 'Sport', 'Cuisine')),
  "disponible" boolean not null default true,
  "proprietaire" uuid default auth.uid() references auth.users (id) on delete cascade
);
alter table "public"."objets" enable row level security;
create index on "public"."objets" ("proprietaire");
comment on column "public"."objets"."categorie" is '@poad {"type":"select","colors":{"Outillage":"blue","Sport":"green","Cuisine":"amber"}}';
