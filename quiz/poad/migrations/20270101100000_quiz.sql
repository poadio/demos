-- Les quiz, leurs questions et les podiums des parties jouées.

create table public.quiz (
  id          text primary key check (id ~ '^[a-z][a-z-]{1,40}$'),
  titre       text not null,
  accroche    text not null,
  emoji       text not null,
  theme       text not null check (theme in ('corail', 'menthe', 'azur', 'soleil')),
  ordre       smallint not null default 0,
  questions   smallint not null default 0          -- tenu à jour par le déclencheur ci-dessous
);

create table public.questions (
  id          bigint generated always as identity primary key,
  quiz_id     text not null references public.quiz (id) on delete cascade,
  ordre       smallint not null,
  texte       text not null,
  choix       jsonb not null check (jsonb_typeof(choix) = 'array' and jsonb_array_length(choix) = 4),
  bonne       smallint not null check (bonne between 0 and 3),
  anecdote    text not null default '',
  duree       smallint not null default 20 check (duree between 5 and 60),
  unique (quiz_id, ordre)
);

-- Une partie terminée : son podium, affiché en direct sur l'accueil
create table public.parties (
  id          uuid primary key default gen_random_uuid(),
  code        text not null,
  quiz_id     text not null references public.quiz (id) on delete cascade,
  joueurs     smallint not null check (joueurs > 0),
  podium      jsonb not null check (jsonb_typeof(podium) = 'array' and jsonb_array_length(podium) between 1 and 3),
  terminee_le timestamptz not null default now()
);
create index on public.parties (terminee_le desc);

create function public.compter_questions() returns trigger language plpgsql set search_path = '' as $$
begin
  update public.quiz q set questions = (select count(*) from public.questions where quiz_id = q.id)
   where q.id in (coalesce(new.quiz_id, old.quiz_id), coalesce(old.quiz_id, new.quiz_id));
  return null;
end $$;
create trigger compter after insert or delete or update of quiz_id on public.questions
  for each row execute function public.compter_questions();

-- RÈGLES D'ACCÈS. Le catalogue et les podiums sont publics. Les questions portent la bonne réponse : aucun joueur ne
-- peut les lire, seul le salon « quiz » (poad/rooms/quiz) le peut, avec son propre jeton. C'est aussi lui seul qui
-- écrit un podium : un score ne se fabrique pas depuis un navigateur.
alter table public.quiz enable row level security;
alter table public.questions enable row level security;
alter table public.parties enable row level security;

create policy "quiz : lecture publique" on public.quiz for select to anon, authenticated using (true);
create policy "parties : lecture publique" on public.parties for select to anon, authenticated using (true);
create policy "questions : lues par le salon quiz" on public.questions for select to authenticated
  using ((select auth.jwt() ->> 'room') = 'quiz');
create policy "parties : écrites par le salon quiz" on public.parties for insert to authenticated
  with check ((select auth.jwt() ->> 'room') = 'quiz' and code = (select auth.jwt() ->> 'room_id'));

alter publication poad_realtime add table public.parties;
