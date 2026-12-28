-- Base locale seulement (poad start sur une base neuve, poad db reset) : un compte d'essai, déjà confirmé.
--   alice@trains.test, mot de passe « trains-demo » (à ne jamais réutiliser ailleurs)
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                        confirmation_token, recovery_token, email_change_token, email_change,
                        raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values ('00000000-0000-0000-0000-000000000000', 'a1111111-1111-4111-8111-111111111111', 'authenticated', 'authenticated',
        'alice@trains.test', extensions.crypt('trains-demo', extensions.gen_salt('bf')), now(), '', '', '', '',
        '{"provider": "email", "providers": ["email"]}', '{}', now(), now());

insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'a1111111-1111-4111-8111-111111111111', 'a1111111-1111-4111-8111-111111111111', 'email',
        '{"sub": "a1111111-1111-4111-8111-111111111111", "email": "alice@trains.test", "email_verified": true}', now(), now(), now());
