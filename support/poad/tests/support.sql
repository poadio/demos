-- poad test : un client ne voit que ses tickets, jamais un brouillon ; seul un agent valide, et une seule fois.
select create_user('lea'); select create_user('marc'); select create_user('sam');
select act_as_admin();
insert into public.agents values (user_id('sam'), 'Sam');

select act_as('lea');
select lives_ok($$ select public.ouvrir_ticket('Batterie', 'Elle ne charge plus') $$, 'Léa ouvre un ticket');
select throws_ok($$ insert into public.messages (ticket_id, auteur, corps) select id, 'agent', 'faux' from public.tickets $$, '42501', null, 'Léa ne se fait pas passer pour un agent');
select throws_ok($$ insert into public.agents values (auth.uid(), 'Léa') $$, '42501', null, 'Léa ne se nomme pas agent');
update public.tickets set priorite = 'haute';
select is((select priorite from public.tickets), null, 'Léa ne change pas sa priorité');

select act_as_admin();
insert into public.brouillons (ticket_id, message_id, corps, origine) select m.ticket_id, m.id, 'Brouillon', 'exemple' from public.messages m join public.tickets t on t.id = m.ticket_id where t.client_id = user_id('lea');

select act_as('lea');
select is_empty('select 1 from public.brouillons', 'Léa ne voit pas le brouillon');
select act_as('marc');
select is_empty('select 1 from public.tickets', 'Marc ne voit pas le ticket de Léa');
select is_empty('select 1 from public.messages', 'ni ses messages');
select throws_ok($$ select public.adresse_client(gen_random_uuid()) $$, '42501', null, 'personne ne lit une adresse par l''API');

select act_as('sam');
select lives_ok($$ select public.valider_brouillon((select b.id from public.brouillons b join public.tickets t on t.id = b.ticket_id where b.statut = 'propose' and t.client_id = user_id('lea')), 'Réponse relue') $$, 'Sam valide');
select throws_ok($$ select public.valider_brouillon((select id from public.brouillons where corps = 'Réponse relue'), 'Encore') $$, 'P0001', null, 'une seule fois');
select act_as('lea');
select is((select statut from public.tickets), 'repondu', 'le ticket est répondu');
select is((select corps from public.messages where auteur = 'agent'), 'Réponse relue', 'Léa lit la réponse relue');
select act_as_anon();
select throws_ok($$ select public.ouvrir_ticket('Sans compte', 'x') $$, '42501', null, 'un visiteur n''ouvre pas de ticket');
select act_as('lea');
select throws_ok($$ insert into public.messages (ticket_id, corps, cree_le) select id, 'antidaté', '2000-01-01' from public.tickets $$, '42501', null, 'Léa n''antidate pas un message');
select throws_ok($$ select public.ouvrir_ticket(repeat(' ', 500) || 'abc', 'x') $$, '23514', null, 'un sujet trop long est refusé');

-- Deux messages à la suite, puis une réponse écrite à la main : jamais un brouillon dépassé
insert into public.messages (ticket_id, corps) select id, 'un' from public.tickets;
insert into public.messages (ticket_id, corps) select id, 'deux' from public.tickets;
select throws_ok($$ select public.deposer_brouillon(gen_random_uuid(), 'x', '{}', 'ia', 'autre', 'basse') $$, '42501', null, 'seul le flow dépose un brouillon');
select act_as_admin();
create temporary view a_moi as select m.* from public.messages m join public.tickets t on t.id = m.ticket_id where t.client_id = user_id('lea');
create temporary view en_attente as select b.* from public.brouillons b join public.tickets t on t.id = b.ticket_id where t.client_id = user_id('lea') and b.statut = 'propose';
select is(public.deposer_brouillon((select id from a_moi where corps = 'un'), 'vieux', '{}', 'exemple', 'autre', 'basse'), false, 'un message dépassé n''a pas de brouillon');
select is(public.deposer_brouillon((select id from a_moi where corps = 'deux'), 'bon', '{}', 'exemple', 'autre', 'basse'), true, 'le dernier message en a un');
insert into public.messages (ticket_id, auteur, corps) select ticket_id, 'agent', 'à la main' from a_moi where corps = 'deux';
select is_empty('select 1 from en_attente', 'une réponse écrite à la main écarte le brouillon');
insert into public.messages (ticket_id, corps) select ticket_id, 'trois' from a_moi where corps = 'deux';
select public.deposer_brouillon((select id from a_moi where corps = 'trois'), 'encore', '{}', 'exemple', 'autre', 'basse');
update public.tickets set statut = 'resolu' where client_id = user_id('lea');
select is_empty('select 1 from en_attente', 'un ticket résolu n''attend plus de réponse');
select tables_have_rls();
