-- poad test : les bonnes réponses sont illisibles pour les joueurs, et seul le salon écrit un podium.

select create_user('alice');

select act_as_admin();
select is((select count(*) from public.quiz), 4::bigint, 'quatre quiz');
select is_empty('select 1 from public.quiz where questions <> 8', 'huit questions chacun, comptées par le déclencheur');

select act_as_anon();
select isnt_empty('select 1 from public.quiz', 'un visiteur lit le catalogue');
select is_empty('select 1 from public.questions', 'un visiteur ne lit aucune question, donc aucune réponse');
select throws_ok($$ insert into public.parties (code, quiz_id, joueurs, podium) values ('1', 'mots', 1, '[{"pseudo":"Triche"}]') $$, '42501', null, 'un visiteur n''écrit pas de podium');

select act_as('alice');
select is_empty('select 1 from public.questions', 'une personne connectée non plus ne lit pas les questions');
select throws_ok($$ insert into public.parties (code, quiz_id, joueurs, podium) values ('1', 'mots', 1, '[{"pseudo":"Triche"}]') $$, '42501', null, 'ni n''écrit de podium');

select act_as_role('authenticated', '{"room":"quiz","room_id":"482913"}');
select is((select count(*) from public.questions where quiz_id = 'mots'), 8::bigint, 'le salon quiz lit les questions');
select lives_ok($$ insert into public.parties (code, quiz_id, joueurs, podium) values ('482913', 'mots', 2, '[{"pseudo":"Zoé","points":900}]') $$, 'le salon quiz écrit le podium de sa partie');
select throws_ok($$ insert into public.parties (code, quiz_id, joueurs, podium) values ('111111', 'mots', 2, '[{"pseudo":"Zoé"}]') $$, '42501', null, 'mais pas celui d''une autre partie');

select act_as_role('authenticated', '{"room":"autre","room_id":"482913"}');
select is_empty('select 1 from public.questions', 'un autre salon ne lit pas les questions');

select act_as_admin();
select tables_have_rls();
