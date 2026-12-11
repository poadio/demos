-- Temps réel : les changements d'objets et d'emprunts sont poussés aux pages ouvertes (le RLS filtre chaque abonné).

alter publication poad_realtime add table "public"."objets";
alter publication poad_realtime add table "public"."emprunts";
