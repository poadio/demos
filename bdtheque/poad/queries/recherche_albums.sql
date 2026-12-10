-- @description Recherche d'albums par titre d'album ou de série, avec la série et l'éditeur, les plus récents d'abord
-- @param q text
-- @param genre text = null
-- @param max int = 20
-- Portage des fichiers SQL nommés du cadriciel (shared/modules_available/sql.js,
-- dossier data/sql) : poad migrate en fait la fonction queries.recherche_albums,
-- appelée par poad.query('recherche_albums', { q }). Droits de l'appelant (RLS).
select a.id,
       a.titre,
       a.tome,
       a.parution,
       s.titre as serie,
       s.genre,
       e.nom as editeur
from public.albums a
join public.series s on s.id = a.serie_id
left join public.editeurs e on e.id = s.editeur_id
where (a.titre ilike '%' || :q || '%' or s.titre ilike '%' || :q || '%')
  and (:genre::text is null or s.genre = :genre)
order by a.parution desc nulls last
limit :max
