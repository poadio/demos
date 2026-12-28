-- poad test : les horaires sont publics et en lecture seule, chacun ne voit que les trains qu'il suit, et une ligne du
-- flux est complétée puis résumée.

select create_user('alice');
select create_user('bruno');

select act_as_admin();
insert into public.passages (trip_id, stop_id, ordre, etat_trajet, etat_arret, depart, retard_depart_s) values
  ('OCESN999001F1_F:OUI:FR:Line::x::87686006:87722025:2:1:20300101', 'StopPoint:OCETGV INOUI-87686006', 0, 'SCHEDULED', 'SCHEDULED', now() + interval '1 hour', 1200);
insert into public.passages (trip_id, stop_id, ordre, etat_trajet, etat_arret, arrivee, retard_arrivee_s) values
  ('OCESN999001F1_F:OUI:FR:Line::x::87686006:87722025:2:1:20300101', 'StopPoint:OCETGV INOUI-87722025', 1, 'SCHEDULED', 'SCHEDULED', now() + interval '3 hours', 600);
select results_eq(
  $$ select numero, categorie, gare, destination, retard, statut from public.passages where numero = '999001' and ordre = 0 $$,
  $$ values ('999001', 'TGV INOUI', 'Paris Gare de Lyon', 'Lyon Perrache', 20, 'retard') $$, 'la ligne du flux est complétée');
select is((select depart_prevu from public.passages where numero = '999001' and ordre = 0), now() + interval '40 minutes', 'l''heure prévue est l''heure estimée moins le retard');
select results_eq(
  $$ select provenance, destination, retard, statut from public.trains where numero = '999001' $$,
  $$ values ('Paris Gare de Lyon', 'Lyon Perrache', 20, 'retard') $$, 'le train est résumé');
select is((select etat from public.gares where code = '87686006'), 'gros_retard', 'la gare prend la couleur du plus grand retard');

insert into public.passages (trip_id, stop_id, ordre, etat_trajet, etat_arret, depart) values
  ('OCESN999002F', 'StopArea:OCE87686006', 0, 'ADDED', 'SCHEDULED', now() + interval '1 hour'),
  ('OCESN999002F', 'StopArea:OCE87722025', 1, 'CANCELED', 'SKIPPED', null);
select is((select destination from public.passages where numero = '999002' and ordre = 0), 'Lyon Perrache', 'un train ajouté trouve son terminus par ses arrêts');
delete from public.passages where numero in ('999001', '999002');
select is((select count(*) from public.trains where numero in ('999001', '999002')), 0::bigint, 'un train sorti du flux disparaît du résumé');

select act_as_anon();
select isnt_empty('select 1 from public.gares where code = ''87686006''', 'un visiteur lit les gares');
select throws_ok('insert into public.suivis (numero) values (''6601'')', '42501', null, 'un visiteur ne suit pas de train');

select act_as('alice');
insert into public.suivis (numero) values ('6601');
select is((select user_id from public.suivis where numero = '6601'), user_id('alice'), 'le suivi est à Alice d''office');
update public.gares set nom = 'Piraté' where code = '87686006';
select is((select nom from public.gares where code = '87686006'), 'Paris Gare de Lyon', 'un connecté ne modifie pas une gare');

select act_as('bruno');
select is_empty('select 1 from public.suivis', 'Bruno ne voit pas les trains d''Alice');
delete from public.suivis;
select act_as('alice');
select is((select count(*) from public.suivis), 1::bigint, 'Bruno ne retire pas le suivi d''Alice');

select act_as_admin();
select tables_have_rls();
