-- « Mes trains » : chacun suit des numéros de train et ne voit que les siens.

create table public.suivis (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  numero    text not null check (numero ~ '^\d{1,8}$'),
  cree_le   timestamptz not null default now(),
  unique (user_id, numero)
);

alter table public.suivis enable row level security;
create policy "suivis : lire les siens" on public.suivis for select to authenticated using (user_id = (select auth.uid()));
create policy "suivis : ajouter les siens" on public.suivis for insert to authenticated with check (user_id = (select auth.uid()));
create policy "suivis : retirer les siens" on public.suivis for delete to authenticated using (user_id = (select auth.uid()));

alter publication poad_realtime add table public.suivis;

-- Ses trains et leur état du moment. security_invoker : la vue applique les règles d'accès de celui qui la lit.
create view public.mes_trains with (security_invoker = true) as
select s.id, s.numero, t.categorie, t.provenance, t.destination, t.depart, t.arrivee,
       coalesce(t.retard, 0) as retard,
       coalesce(t.statut, 'absent') as statut       -- pas de circulation annoncée en ce moment
  from public.suivis s
  left join public.trains t on t.numero = s.numero;
