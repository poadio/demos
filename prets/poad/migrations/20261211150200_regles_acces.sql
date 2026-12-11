-- Règles d'accès (RLS) : chaque connecté voit tous les objets et tous les emprunts,
-- mais ne crée, ne modifie et ne supprime que ses objets et ses emprunts. Un visiteur sans compte ne voit rien.

create policy "objets: lecture des connectés" on "public"."objets" as permissive for select to "authenticated" using (true);
create policy "objets: tout sur ses lignes" on "public"."objets" as permissive for all to "authenticated"
  using (proprietaire = (select auth.uid())) with check (proprietaire = (select auth.uid()));

create policy "emprunts: lecture des connectés" on "public"."emprunts" as permissive for select to "authenticated" using (true);
create policy "emprunts: tout sur ses lignes" on "public"."emprunts" as permissive for all to "authenticated"
  using (emprunteur = (select auth.uid())) with check (emprunteur = (select auth.uid()));
