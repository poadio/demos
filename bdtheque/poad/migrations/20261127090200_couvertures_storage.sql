-- couvertures_storage : remplace backend/utils/s3.js (client MinIO, bucket du
-- projet sur un S3 externe). Bucket public en lecture, écriture réservée
-- aux ADMIN (rôle de public.profil).
insert into storage.buckets (id, name, public)
values ('couvertures', 'couvertures', true)
on conflict (id) do update set public = excluded.public;

create policy "couvertures: lecture" on storage.objects for select to anon, authenticated
  using (bucket_id = 'couvertures');
create policy "couvertures: admin ajoute" on storage.objects for insert to authenticated
  with check (bucket_id = 'couvertures' and public.has_role('ADMIN'));
create policy "couvertures: admin remplace" on storage.objects for update to authenticated
  using (bucket_id = 'couvertures' and public.has_role('ADMIN'))
  with check (bucket_id = 'couvertures' and public.has_role('ADMIN'));
create policy "couvertures: admin supprime" on storage.objects for delete to authenticated
  using (bucket_id = 'couvertures' and public.has_role('ADMIN'));
