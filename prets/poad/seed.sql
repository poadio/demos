-- Données d'exemple (base locale seulement : appliqué par poad start sur une base neuve, et par poad db reset).
-- Deux comptes d'essai, déjà confirmés, mot de passe commun « prets-demo » (à ne jamais réutiliser ailleurs) :
--   alice@prets.test et bruno@prets.test
-- Tout est fictif.

create temporary table _comptes (id uuid, email text) on commit drop;
insert into _comptes values
  ('a1111111-1111-4111-8111-111111111111', 'alice@prets.test'),
  ('b2222222-2222-4222-8222-222222222222', 'bruno@prets.test');

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                        confirmation_token, recovery_token, email_change_token, email_change,
                        raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
select '00000000-0000-0000-0000-000000000000', c.id, 'authenticated', 'authenticated', c.email,
       extensions.crypt('prets-demo', extensions.gen_salt('bf')), now(),
       '', '', '', '',
       '{"provider": "email", "providers": ["email"]}', '{}', now(), now()
  from _comptes c;

insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), c.id, c.id::text, 'email',
       jsonb_build_object('sub', c.id::text, 'email', c.email, 'email_verified', true), now(), now(), now()
  from _comptes c;

insert into public.objets (id, nom, categorie, disponible, proprietaire) values
  ('0b1e0000-0000-4000-8000-000000000001', 'Perceuse-visseuse', 'Outillage', true,  'a1111111-1111-4111-8111-111111111111'),
  ('0b1e0000-0000-4000-8000-000000000002', 'Échelle 3 plans',   'Outillage', true,  'a1111111-1111-4111-8111-111111111111'),
  ('0b1e0000-0000-4000-8000-000000000003', 'Appareil à raclette','Cuisine',  false, 'a1111111-1111-4111-8111-111111111111'),
  ('0b1e0000-0000-4000-8000-000000000004', 'Raquettes de badminton', 'Sport', true, 'a1111111-1111-4111-8111-111111111111'),
  ('0b1e0000-0000-4000-8000-000000000005', 'Ponceuse orbitale', 'Outillage', true,  'b2222222-2222-4222-8222-222222222222'),
  ('0b1e0000-0000-4000-8000-000000000006', 'Tente 4 places',    'Sport',     false, 'b2222222-2222-4222-8222-222222222222'),
  ('0b1e0000-0000-4000-8000-000000000007', 'Sorbetière',        'Cuisine',   true,  'b2222222-2222-4222-8222-222222222222'),
  ('0b1e0000-0000-4000-8000-000000000008', 'Vélo d''appartement','Sport',    true,  'b2222222-2222-4222-8222-222222222222');

insert into public.emprunts (objet_id, emprunteur, retour_prevu) values
  ('0b1e0000-0000-4000-8000-000000000006', 'a1111111-1111-4111-8111-111111111111', current_date + 10),
  ('0b1e0000-0000-4000-8000-000000000003', 'b2222222-2222-4222-8222-222222222222', current_date + 3);
