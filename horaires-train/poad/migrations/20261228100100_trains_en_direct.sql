-- Le flux SNCF (poad/streams/sncf-horaires.yaml) écrit dans « passages » : une ligne par train et par gare. Des
-- déclencheurs complètent chaque ligne (numéro, gares, retard en minutes), puis tiennent à jour un résumé par train
-- (« trains ») et par gare (« gares »). Les applications n'ont plus qu'à afficher ces trois tables.

-- « if not exists » : au tout premier démarrage, le flux peut passer avant cette migration et créer sa table lui-même.
create table if not exists public.passages (
  trip_id             text not null,
  stop_id             text not null,
  ordre               integer,
  date_depart_trajet  date,
  etat_trajet         text,
  etat_arret          text,
  arrivee             timestamptz,             -- heure estimée, retard compris
  retard_arrivee_s    integer,
  depart              timestamptz,
  retard_depart_s     integer,
  maj_producteur      timestamptz,
  _updated_at         timestamptz not null default now(),
  primary key (trip_id, stop_id)
);

truncate public.passages;                      -- le flux la remplit en moins d'une minute

-- Colonnes calculées à l'écriture, par passage_completer() plus bas
alter table public.passages
  add column id              text not null,    -- une seule colonne pour désigner la ligne, dans les applications
  add column gare_code       text,
  add column gare            text,
  add column numero          text,
  add column categorie       text,
  add column provenance      text,
  add column destination     text,
  add column arrivee_prevue  timestamptz,      -- heure de la fiche horaire
  add column depart_prevu    timestamptz,
  add column retard          integer not null default 0,   -- en minutes
  add column statut          text not null default 'a_lheure' check (statut in ('a_lheure', 'retard', 'supprime'));

create unique index passages_id_idx on public.passages (id);
alter table public.passages replica identity using index passages_id_idx;   -- le temps réel désigne une ligne par son id
create index passages_depart_idx on public.passages (gare_code, depart_prevu);
create index passages_arrivee_idx on public.passages (gare_code, arrivee_prevue);
create index passages_numero_idx on public.passages (numero);

create table public.trains (
  trip_id      text primary key,
  numero       text not null,
  categorie    text,
  provenance   text,
  destination  text,
  depart       timestamptz,
  arrivee      timestamptz,
  retard       integer not null default 0,     -- le plus grand retard sur le trajet, en minutes
  statut       text not null default 'a_lheure' check (statut in ('a_lheure', 'retard', 'supprime'))
);

create index trains_numero_idx on public.trains (numero);

alter table public.passages enable row level security;
alter table public.trains enable row level security;
create policy "passages : lecture" on public.passages for select to anon, authenticated using (true);
create policy "trains : lecture" on public.trains for select to anon, authenticated using (true);
alter publication poad_realtime add table public.trains;
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'poad_realtime' and schemaname = 'public' and tablename = 'passages') then
    alter publication poad_realtime add table public.passages;
  end if;
end $$;

-- 1. Compléter une ligne du flux.
--    trip_id : OCESN7082F…::<gare de départ>:<terminus>:…   stop_id : StopPoint:OCETGV INOUI-<gare>
--    Un train ajouté le jour même n'a pas de gares dans son trip_id : passages_resumer() les trouve par ses arrêts.
create function public.passage_completer() returns trigger
language plpgsql set search_path = '' as $$
declare
  trajet text[] := regexp_match(new.trip_id, ':(\d{8}):(\d{8}):');
begin
  new.id := new.trip_id || '/' || new.stop_id;
  new.gare_code := right(new.stop_id, 8);
  new.numero := coalesce(substring(new.trip_id from '^OCESN(\d+)'), new.trip_id);
  new.categorie := coalesce(regexp_replace(substring(new.stop_id from '^StopPoint:OCE(.+)-\d{8}$'), '^Train ', ''), 'Train');
  new.gare := (select g.nom from public.gares g where g.code = new.gare_code);
  new.provenance := coalesce((select g.nom from public.gares g where g.code = trajet[1]), new.provenance);
  new.destination := coalesce((select g.nom from public.gares g where g.code = trajet[2]), new.destination);
  new.arrivee_prevue := new.arrivee - make_interval(secs => coalesce(new.retard_arrivee_s, 0));
  new.depart_prevu := new.depart - make_interval(secs => coalesce(new.retard_depart_s, 0));
  new.retard := greatest(0, round(coalesce(new.retard_depart_s, new.retard_arrivee_s, 0) / 60.0));
  new.statut := case
    when new.etat_trajet = 'CANCELED' or new.etat_arret = 'SKIPPED' then 'supprime'
    when new.retard > 0 then 'retard'
    else 'a_lheure' end;
  return new;
end $$;

create trigger passage_completer before insert or update on public.passages
  for each row execute function public.passage_completer();

-- 2. Après chaque lot du flux : résumer les trains touchés, puis les gares. Une ligne n'est réécrite que si elle change :
--    les applications ne reçoivent que de vrais changements.
create function public.passages_resumer() returns trigger
language plpgsql set search_path = '' as $$
begin
  if pg_trigger_depth() > 1 then return null; end if;   -- la mise à jour de « passages » plus bas relance ce déclencheur

  delete from public.trains t
   where t.trip_id in (select l.trip_id from lignes l)
     and not exists (select 1 from public.passages p where p.trip_id = t.trip_id);

  insert into public.trains as t (trip_id, numero, categorie, provenance, destination, depart, arrivee, retard, statut)
  select p.trip_id, min(p.numero), min(p.categorie),
         (array_agg(p.gare order by p.ordre))[1], (array_agg(p.gare order by p.ordre desc))[1],
         min(p.depart_prevu), max(p.arrivee_prevue), max(p.retard),
         case when bool_and(p.statut = 'supprime') then 'supprime' when max(p.retard) > 0 then 'retard' else 'a_lheure' end
    from public.passages p
   where p.trip_id in (select l.trip_id from lignes l)
   group by p.trip_id
  on conflict (trip_id) do update
     set (provenance, destination, depart, arrivee, retard, statut)
       = (excluded.provenance, excluded.destination, excluded.depart, excluded.arrivee, excluded.retard, excluded.statut)
   where (t.provenance, t.destination, t.depart, t.arrivee, t.retard, t.statut)
      is distinct from (excluded.provenance, excluded.destination, excluded.depart, excluded.arrivee, excluded.retard, excluded.statut);

  -- Trains ajoutés le jour même : leur départ et leur terminus, sur chacun de leurs passages
  update public.passages p set provenance = t.provenance, destination = t.destination
    from public.trains t
   where p.trip_id = t.trip_id and p.destination is null and t.destination is not null
     and p.trip_id in (select l.trip_id from lignes l);

  -- Les gares : les trains encore attendus (cinq minutes de marge), leur plus grand retard, et la couleur de la carte
  update public.gares g
     set trains = r.trains, retard = r.retard, supprimes = r.supprimes, etat = r.etat
    from (
      select x.code, count(p.trip_id)::integer as trains, coalesce(max(p.retard), 0) as retard,
             (count(*) filter (where p.statut = 'supprime'))::integer as supprimes,
             case
               when count(p.trip_id) = 0 then 'aucun'
               when bool_and(p.statut = 'supprime') then 'supprime'
               when max(p.retard) >= 15 then 'gros_retard'
               when max(p.retard) >= 5 then 'retard'
               else 'a_lheure' end as etat
        from public.gares x
        left join public.passages p on p.gare_code = x.code and coalesce(p.depart, p.arrivee) > now() - interval '5 minutes'
       group by x.code
    ) r
   where g.code = r.code
     and (g.trains, g.retard, g.supprimes, g.etat) is distinct from (r.trains, r.retard, r.supprimes, r.etat);
  return null;
end $$;

create trigger passages_ajoutes after insert on public.passages
  referencing new table as lignes for each statement execute function public.passages_resumer();
create trigger passages_modifies after update on public.passages
  referencing new table as lignes for each statement execute function public.passages_resumer();
create trigger passages_retires after delete on public.passages
  referencing old table as lignes for each statement execute function public.passages_resumer();
