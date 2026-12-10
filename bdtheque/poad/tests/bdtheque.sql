-- Règles d'accès de la bdthèque (poad test) : catalogue en lecture publique, écrit par un ADMIN ;
-- exemplaires : chacun les siens.
select tables_have_rls('public');

select act_as_admin();
select create_user('alice');
select create_user('bob');
insert into public.series (titre, genre) values ('Série de test', 'aventure');
insert into public.albums (serie_id, tome, titre) select id, 1, 'Album de test' from public.series where titre = 'Série de test';

select act_as('alice');
select ok(public.has_role('GUEST'), 'un nouvel inscrit reçoit le rôle GUEST');
select ok(not public.has_role('ADMIN'), 'et pas ADMIN');
select throws_ok($$insert into public.series (titre, genre) values ('Pirate', 'humour')$$, '42501', null, 'un GUEST ne peut pas écrire au catalogue');
insert into public.exemplaires (album_id) select id from public.albums where titre = 'Album de test';
select results_eq($$select count(*)::int from public.exemplaires$$, array[1], 'Alice voit son exemplaire');

select act_as('bob');
select is_empty($$select 1 from public.exemplaires$$, 'Bob ne voit pas la collection d''Alice');

select act_as_anon();
select isnt_empty($$select 1 from public.albums where titre = 'Album de test'$$, 'le catalogue se lit sans compte');
select is_empty($$select 1 from public.exemplaires$$, 'un visiteur ne voit aucune collection');
