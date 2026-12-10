-- seed.sql : catalogue de démonstration, déterministe (setseed), assez gros
-- pour un test de charge : 40 éditeurs, 3 000 auteurs, 2 000 séries,
-- ~20 000 albums, ~45 000 liens album-auteur.
-- Appliqué par poad start sur une base neuve, ou poad db seed.
-- Les utilisateurs de test et leurs exemplaires sont créés par
-- scripts/seed-users.mjs (API d'administration d'auth : mots de passe hachés par le service).

select setseed(0.42);

insert into public.editeurs (nom, pays)
select nom, pays from (values
  ('Dupuis', 'Belgique'), ('Dargaud', 'France'), ('Le Lombard', 'Belgique'), ('Casterman', 'Belgique'),
  ('Glénat', 'France'), ('Delcourt', 'France'), ('Soleil', 'France'), ('Futuropolis', 'France'),
  ('L''Association', 'France'), ('Rue de Sèvres', 'France'), ('Bamboo', 'France'), ('Fluide Glacial', 'France'),
  ('Les Humanoïdes Associés', 'France'), ('Kana', 'Belgique'), ('Pika', 'France'), ('Ki-oon', 'France'),
  ('Vents d''Ouest', 'France'), ('Grand Angle', 'France'), ('Sarbacane', 'France'), ('Actes Sud BD', 'France'),
  ('Cornélius', 'France'), ('Ankama', 'France'), ('Paquet', 'Suisse'), ('Marsu Productions', 'Monaco'),
  ('Albin Michel', 'France'), ('Steinkis', 'France'), ('La Boîte à Bulles', 'France'), ('Çà et Là', 'France'),
  ('Akileos', 'France'), ('Urban Comics', 'France'), ('Panini', 'Italie'), ('Bao Publishing', 'Italie'),
  ('Norma', 'Espagne'), ('Carlsen', 'Allemagne'), ('Fantagraphics', 'États-Unis'), ('Drawn & Quarterly', 'Canada'),
  ('La Pastèque', 'Canada'), ('Kamiti', 'France'), ('Éditions Jungle', 'France'), ('Michel Lafon', 'France')
) v(nom, pays);

insert into public.auteurs (nom, prenom, pseudonyme, nationalite, naissance)
select
  (array['Martin','Bernard','Dubois','Thomas','Robert','Richard','Petit','Durand','Leroy','Moreau','Simon','Laurent','Lefebvre','Michel','Garcia','David','Bertrand','Roux','Vincent','Fournier','Morel','Girard','André','Lefèvre','Mercier','Dupont','Lambert','Bonnet','François','Martinez','Peeters','Janssens','Maes','Jacobs','Mertens','Willems','Claes','Goossens','Wouters','De Smet'])[1 + floor(random() * 40)::int],
  (array['Jean','Marie','Pierre','Claire','Luc','Anne','Paul','Sophie','Marc','Julie','François','Lucie','Yves','Hélène','André','Camille','Hugo','Léa','Emmanuel','Chloé','Benoît','Inès','Mathieu','Zoé','Régis','Pénélope','Lewis','Riad','Catherine','Enki'])[1 + floor(random() * 30)::int],
  case when random() < 0.25 then (array['Zep','Fred','Jul','Boulet','Sfar','Tome','Janry','Cosey','Derib','Hermann','Midam','Dany','Achdé','Batem','Turk','Bob','Walthéry','Cauvin','Lambil','Raoul'])[1 + floor(random() * 20)::int] || ' ' || g end,
  (array['France','Belgique','Suisse','Canada','Italie','Espagne','Japon','Argentine'])[1 + floor(random() * 8)::int],
  date '1930-01-01' + (random() * 25000)::int
from generate_series(1, 3000) g;

insert into public.series (titre, genre, editeur_id, terminee, debut)
select
  (array['Les Aventures de','Le Secret de','La Légende de','Les Chroniques de','Le Retour de','Les Mystères de','La Quête de','Les Voyages de','Le Dernier','La Saga de','Les Enquêtes de','Le Monde de'])[1 + floor(random() * 12)::int]
  || ' ' ||
  (array['Valérian','Spirou','Blake','Thorgal','Lucky','Corto','Yoko','Natacha','Buck','Bob','Jerôme','Aria','Lanfeust','Blueberry','Largo','Tif','Gil','Michel','Johan','Alix','Lefranc','Ric','Marsupilami','Cédric','Gaston','Boule','Titeuf','Ernest','Rosalie','Achille'])[1 + floor(random() * 30)::int]
  || case when random() < 0.6 then ' ' || g else '' end,
  (array['aventure','humour','polar','science-fiction','fantastique','historique','western','jeunesse','roman graphique','manga'])[1 + floor(random() * 10)::int],
  1 + floor(random() * 40)::int,
  random() < 0.4,
  (1950 + floor(random() * 75))::smallint
from generate_series(1, 2000) g;

-- 1 à 19 albums par série (~20 000), tomes numérotés, parutions espacées d'un an environ
insert into public.albums (serie_id, tome, titre, isbn, parution, pages, prix, resume, note_moyenne)
select
  s.id,
  t::smallint,
  (array['L''Île','Le Trésor','La Nuit','Le Piège','La Menace','Le Réveil','L''Ombre','La Cité','Le Serment','La Fuite','Le Duel','La Prophétie','Le Masque','Le Temple','La Tempête'])[1 + floor(random() * 15)::int]
  || ' ' ||
  (array['noire','perdue','du dragon','des sables','oubliée','d''argent','maudite','sans nom','de cristal','du nord','écarlate','des brumes'])[1 + floor(random() * 12)::int],
  '978-2-' || lpad((s.id * 100 + t)::text, 8, '0'),
  make_date(least(s.debut + t - 1, 2026), 1 + floor(random() * 12)::int, 1 + floor(random() * 28)::int),
  (44 + floor(random() * 4) * 8)::smallint,
  round((9.95 + random() * 15)::numeric, 2),
  'Tome ' || t || ' de ' || s.titre || '. ' ||
  (array['Une aventure trépidante.','Le héros fait face à son passé.','Rien ne sera plus comme avant.','Un huis clos haletant.','Le grand final de ce cycle.'])[1 + floor(random() * 5)::int],
  round((2 + random() * 3)::numeric, 2)
from public.series s
-- s.id * 0 : rend l'appel corrélé, sinon random() n'est évalué qu'une fois pour toutes les séries
cross join lateral generate_series(1, 1 + floor(random() * 19 + s.id * 0)::int) t;

-- Couverture : chemin attendu dans le bucket (une image par série, envoyée par scripts/seed-storage.mjs)
update public.albums set couverture = 'series/' || serie_id || '.svg';

-- Scénariste, dessinateur, parfois coloriste : les mêmes pour toute une série, comme souvent
with equipe as (
  select s.id as serie_id,
         1 + floor(random() * 3000)::int as scenariste,
         1 + floor(random() * 3000)::int as dessinateur,
         case when random() < 0.3 then 1 + floor(random() * 3000)::int end as coloriste
  from public.series s
)
insert into public.albums_auteurs (album_id, auteur_id, role)
select a.id, x.auteur_id, x.role
from public.albums a
join equipe e on e.serie_id = a.serie_id
cross join lateral (values (e.scenariste, 'scenario'), (e.dessinateur, 'dessin'), (e.coloriste, 'couleur')) x(auteur_id, role)
where x.auteur_id is not null
on conflict do nothing;

analyze;
