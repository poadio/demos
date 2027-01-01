-- Comptes d'essai (base locale seulement), mot de passe commun « support-demo ». Tout est fictif.
--   lea@support.test et marc@support.test : clients ; sam@support.test : l'équipe
create temporary table _c (id uuid, email text) on commit drop;
insert into _c values ('a1111111-1111-4111-8111-111111111111', 'lea@support.test'), ('b2222222-2222-4222-8222-222222222222', 'marc@support.test'), ('c3333333-3333-4333-8333-333333333333', 'sam@support.test');
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, confirmation_token, recovery_token, email_change_token, email_change, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
select '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', email, extensions.crypt('support-demo', extensions.gen_salt('bf')), now(), '', '', '', '', '{"provider": "email", "providers": ["email"]}', '{}', now(), now() from _c;
insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), id, id::text, 'email', jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true), now(), now(), now() from _c;
insert into public.agents values ('c3333333-3333-4333-8333-333333333333', 'Sam');
