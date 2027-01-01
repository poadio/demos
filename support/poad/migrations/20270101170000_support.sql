-- Support client : un client écrit, un flow prépare une réponse, un agent la valide, un flow l'envoie.

create table public.agents (user_id uuid primary key references auth.users on delete cascade, nom text not null);
alter table public.agents enable row level security;

-- SECURITY DEFINER hors de l'API (schéma privé) : les règles d'accès s'en servent sans boucler sur agents
create schema prive;
grant usage on schema prive to authenticated, service_role;
create function prive.est_agent() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.agents a where a.user_id = (select auth.uid())) $$;
revoke all on function prive.est_agent() from public;
grant execute on function prive.est_agent() to authenticated, service_role;

create table public.articles (
  id bigint generated always as identity primary key,
  titre text not null unique, corps text not null,
  categorie text not null check (categorie in ('livraison', 'retour', 'facture', 'technique', 'autre')));
alter table public.articles enable row level security;

create table public.tickets (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated always as identity (start with 1001) unique,
  client_id uuid not null default auth.uid() references auth.users on delete cascade,
  sujet text not null check (length(trim(sujet)) >= 3 and length(sujet) <= 120),
  statut text not null default 'nouveau' check (statut in ('nouveau', 'a_valider', 'repondu', 'resolu')),
  categorie text check (categorie in ('livraison', 'retour', 'facture', 'technique', 'autre')),
  priorite text check (priorite in ('basse', 'normale', 'haute')),
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now());
create index on public.tickets (client_id);
create index on public.tickets (statut, maj_le desc);
alter table public.tickets enable row level security;

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  rang bigint generated always as identity unique,
  ticket_id uuid not null references public.tickets on delete cascade,
  auteur text not null default 'client' check (auteur in ('client', 'agent')),
  auteur_id uuid default auth.uid() references auth.users on delete set null,
  corps text not null check (length(trim(corps)) >= 1 and length(corps) <= 4000),
  cree_le timestamptz not null default now());
create index on public.messages (ticket_id, cree_le);
alter table public.messages enable row level security;

-- Le client ne voit jamais un brouillon ; un seul par message reçu, même si le flow recommence
create table public.brouillons (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets on delete cascade,
  message_id uuid not null unique references public.messages on delete cascade,
  corps text not null,
  articles text[] not null default '{}',
  origine text not null check (origine in ('ia', 'exemple')),
  statut text not null default 'propose' check (statut in ('propose', 'valide', 'ecarte')),
  valide_par uuid references auth.users on delete set null,
  cree_le timestamptz not null default now());
create index on public.brouillons (ticket_id);
alter table public.brouillons enable row level security;

create policy "chacun sait s'il est agent" on public.agents for select to authenticated using (user_id = (select auth.uid()));
create policy "articles lus par les connectés" on public.articles for select to authenticated using (true);
create policy "mes tickets, ou tous pour un agent" on public.tickets for select to authenticated
  using (client_id = (select auth.uid()) or (select prive.est_agent()));
create policy "un client ouvre son ticket" on public.tickets for insert to authenticated
  with check (client_id = (select auth.uid()) and statut = 'nouveau' and categorie is null and priorite is null
    and cree_le = now() and maj_le = now());
create policy "un agent met à jour" on public.tickets for update to authenticated
  using ((select prive.est_agent())) with check ((select prive.est_agent()));
create policy "messages des tickets visibles" on public.messages for select to authenticated
  using (exists (select 1 from public.tickets t where t.id = ticket_id));
create policy "écrire sous son propre rôle" on public.messages for insert to authenticated
  with check (auteur_id = (select auth.uid()) and cree_le = now() and case auteur
    when 'agent' then (select prive.est_agent())
    else exists (select 1 from public.tickets t where t.id = ticket_id and t.client_id = (select auth.uid())) end);
create policy "brouillons lus par les agents" on public.brouillons for select to authenticated using ((select prive.est_agent()));
create policy "brouillons tranchés par les agents" on public.brouillons for update to authenticated
  using ((select prive.est_agent())) with check ((select prive.est_agent()));

-- Chaque message fait avancer son ticket
create function prive.suivre_message() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.tickets set maj_le = now(), statut = case new.auteur when 'agent' then 'repondu' else 'nouveau' end where id = new.ticket_id;
  -- un brouillon écrit avant ce message, du client ou de l'équipe, ne répond plus à la question
  update public.brouillons set statut = 'ecarte' where ticket_id = new.ticket_id and statut = 'propose';
  return null;
end $$;
revoke all on function prive.suivre_message() from public;
create trigger suivre_message after insert on public.messages for each row execute function prive.suivre_message();

-- Un ticket résolu n'attend plus de réponse
create function prive.clore_ticket() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.brouillons set statut = 'ecarte' where ticket_id = new.id and statut = 'propose';
  return null;
end $$;
revoke all on function prive.clore_ticket() from public;
create trigger clore_ticket after update on public.tickets for each row when (new.statut = 'resolu' and old.statut <> 'resolu') execute function prive.clore_ticket();

-- Le flow dépose son brouillon. Le ticket est verrouillé : si un autre message est arrivé entre-temps, ou si le ticket
-- est résolu, rien n'est écrit ; il ne reste donc jamais deux brouillons à valider.
create function public.deposer_brouillon(message uuid, corps text, articles text[], origine text, categorie text, priorite text)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare m public.messages; etat text;
begin
  select * into m from public.messages where id = deposer_brouillon.message;
  select t.statut into etat from public.tickets t where t.id = m.ticket_id for update;
  if etat is distinct from 'nouveau' or exists (select 1 from public.messages x where x.ticket_id = m.ticket_id and x.rang > m.rang) then return false; end if;
  insert into public.brouillons (ticket_id, message_id, corps, articles, origine)
    values (m.ticket_id, m.id, deposer_brouillon.corps, deposer_brouillon.articles, deposer_brouillon.origine);
  update public.tickets t set statut = 'a_valider', categorie = deposer_brouillon.categorie, priorite = deposer_brouillon.priorite where t.id = m.ticket_id;
  return true;
end $$;
revoke all on function public.deposer_brouillon(uuid, text, text[], text, text, text) from public, anon, authenticated;
grant execute on function public.deposer_brouillon(uuid, text, text[], text, text, text) to service_role;

-- Ouvrir un ticket et son premier message ensemble, avec les droits de l'appelant
create function public.ouvrir_ticket(sujet text, message text) returns uuid language plpgsql security invoker set search_path = '' as $$
declare t uuid;
begin
  insert into public.tickets (sujet) values (ouvrir_ticket.sujet) returning id into t;
  insert into public.messages (ticket_id, corps) values (t, message);
  return t;
end $$;

-- Valider : le brouillon, corrigé ou non, devient la réponse. Deux agents à la fois : un seul envoi.
create function public.valider_brouillon(brouillon uuid, texte text) returns uuid language plpgsql security invoker set search_path = '' as $$
declare b public.brouillons; m uuid;
begin
  update public.brouillons set statut = 'valide', corps = texte, valide_par = (select auth.uid())
   where id = brouillon and statut = 'propose' returning * into b;
  if not found then raise exception 'Ce brouillon a déjà été traité.' using errcode = 'P0001'; end if;
  insert into public.messages (ticket_id, auteur, corps) values (b.ticket_id, 'agent', texte) returning id into m;
  return m;
end $$;
revoke all on function public.ouvrir_ticket(text, text), public.valider_brouillon(uuid, text) from public, anon;
grant execute on function public.ouvrir_ticket(text, text), public.valider_brouillon(uuid, text) to authenticated;

alter publication poad_realtime add table public.tickets, public.messages, public.brouillons;

insert into public.articles (titre, categorie, corps) values
  ('Délais de livraison', 'livraison', 'Un vélo part sous 3 jours ouvrés et arrive en 5 à 8 jours ouvrés. Le lien de suivi est envoyé au départ du colis.'),
  ('Colis abîmé', 'livraison', 'Envoyez une photo sous 7 jours : la pièce abîmée est remplacée sans frais.'),
  ('Retour et remboursement', 'retour', 'Un article se retourne sous 30 jours. Le remboursement arrive 5 jours ouvrés après la réception du retour.'),
  ('Obtenir une facture', 'facture', 'La facture se télécharge dans Mon compte, rubrique Commandes. Une correction d''adresse se demande au support.'),
  ('Batterie qui ne charge pas', 'technique', 'Nettoyez les contacts, puis maintenez le bouton de la batterie 10 secondes. Si le voyant reste éteint, la batterie est remplacée sous garantie 2 ans.'),
  ('Freins qui grincent', 'technique', 'Un frein neuf se rode en 20 freinages progressifs. Ensuite, nettoyez le disque à l''alcool ménager.');

-- L'adresse du client, pour l'e-mail de réponse : service_role seulement
create function public.adresse_client(ticket uuid) returns text language sql stable security definer set search_path = '' as
$$ select u.email from public.tickets t join auth.users u on u.id = t.client_id where t.id = ticket $$;
revoke all on function public.adresse_client(uuid) from public, anon, authenticated;
grant execute on function public.adresse_client(uuid) to service_role;
