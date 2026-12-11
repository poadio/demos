-- poad test : règles d'accès de la démo « Prêts de matériel ».
-- Chacun voit tout, ne modifie que ses objets et ses emprunts ; un visiteur ne voit rien.

select create_user('alice');
select create_user('bruno');

select act_as('alice');
insert into public.objets (nom, categorie) values ('Scie sauteuse', 'Outillage');
select is((select proprietaire from public.objets where nom = 'Scie sauteuse'), user_id('alice'), 'le propriétaire est posé d''office');
select is((select disponible from public.objets where nom = 'Scie sauteuse'), true, 'un nouvel objet est disponible par défaut');

select act_as('bruno');
select is((select count(*) from public.objets where nom = 'Scie sauteuse'), 1::bigint, 'Bruno voit l''objet d''Alice');
update public.objets set nom = 'Scie à moi' where nom = 'Scie sauteuse';
select is((select count(*) from public.objets where nom = 'Scie à moi'), 0::bigint, 'Bruno ne modifie pas l''objet d''Alice');
delete from public.objets where nom = 'Scie sauteuse';
select is((select count(*) from public.objets where nom = 'Scie sauteuse'), 1::bigint, 'Bruno ne supprime pas l''objet d''Alice');
select throws_ok(
  format('insert into public.objets (nom, proprietaire) values (''Faux'', %L)', user_id('alice')),
  '42501', null, 'Bruno ne crée pas un objet au nom d''Alice');

insert into public.emprunts (objet_id, retour_prevu) select id, current_date + 7 from public.objets where nom = 'Scie sauteuse';
select is((select e.emprunteur from public.emprunts e join public.objets o on o.id = e.objet_id where o.nom = 'Scie sauteuse'), user_id('bruno'), 'Bruno emprunte l''objet d''Alice');

select act_as('alice');
select is((select count(*) from public.emprunts e join public.objets o on o.id = e.objet_id where o.nom = 'Scie sauteuse'), 1::bigint, 'Alice voit l''emprunt de Bruno');
update public.emprunts set retour_prevu = current_date where emprunteur = user_id('bruno');
select is((select e.retour_prevu from public.emprunts e join public.objets o on o.id = e.objet_id where o.nom = 'Scie sauteuse'), current_date + 7, 'Alice ne modifie pas l''emprunt de Bruno');

select act_as_anon();
select is_empty('select * from public.objets', 'un visiteur ne voit aucun objet');
select is_empty('select * from public.emprunts', 'un visiteur ne voit aucun emprunt');

select act_as_admin();
select tables_have_rls();
