-- Quatre quiz de huit questions. Ajouter le vôtre : une ligne dans quiz, ses questions dans questions.
insert into public.quiz (id, titre, accroche, emoji, theme, ordre) values
  ('tour-du-monde', 'Tour du monde',      'Capitales, records et drapeaux',     '🌍', 'azur',   1),
  ('gourmandises',  'Gourmandises',       'Ce qu’il y a vraiment dans l’assiette', '🍅', 'corail', 2),
  ('sciences',      'Curieux de sciences', 'Du cœur des pieuvres à Vénus',       '🐙', 'menthe', 3),
  ('mots',          'Drôles de mots',     'Les surprises du français',          '🦜', 'soleil', 4);

insert into public.questions (quiz_id, ordre, texte, choix, bonne, anecdote) values
  ('tour-du-monde', 1, 'Quelle est la capitale de l’Australie ?', '["Sydney", "Melbourne", "Canberra", "Perth"]', 2, 'Sydney et Melbourne se disputaient le titre : on a bâti Canberra entre les deux.'),
  ('tour-du-monde', 2, 'Quel pays a le plus de fuseaux horaires, outre-mer compris ?', '["La Russie", "La France", "Les États-Unis", "La Chine"]', 1, 'Douze pour la France grâce à l’outre-mer, onze pour la Russie. La Chine n’en utilise qu’un.'),
  ('tour-du-monde', 3, 'Quel est le plus grand désert du monde ?', '["Le Sahara", "Le Gobi", "L’Arabie", "L’Antarctique"]', 3, 'Un désert se reconnaît à ses faibles précipitations, pas à sa chaleur.'),
  ('tour-du-monde', 4, 'Quel pays a un drapeau qui n’est ni rectangulaire ni carré ?', '["Le Népal", "La Suisse", "Le Bhoutan", "Le Qatar"]', 0, 'Deux triangles superposés, qui évoquent l’Himalaya.'),
  ('tour-du-monde', 5, 'Quel fleuve traverse quatre capitales ?', '["Le Rhin", "Le Danube", "Le Nil", "L’Amazone"]', 1, 'Vienne, Bratislava, Budapest et Belgrade.'),
  ('tour-du-monde', 6, 'Quelle est la plus grande île du monde ?', '["Madagascar", "Bornéo", "Le Groenland", "L’Islande"]', 2, 'Environ quatre fois la France métropolitaine, pour moins de 60 000 habitants.'),
  ('tour-du-monde', 7, 'Quelle grande ville est à cheval sur deux continents ?', '["Le Caire", "Istanbul", "Athènes", "Dubaï"]', 1, 'Le Bosphore y sépare l’Europe de l’Asie.'),
  ('tour-du-monde', 8, 'Quel est le plus petit pays du monde ?', '["Monaco", "Saint-Marin", "Nauru", "Le Vatican"]', 3, 'Moins d’un demi-kilomètre carré.'),

  ('gourmandises', 1, 'Quel fromage met-on dans une tartiflette ?', '["Du reblochon", "Du comté", "Du roquefort", "De la mozzarella"]', 0, 'La recette est récente : elle s’est répandue dans les années 1980.'),
  ('gourmandises', 2, 'De quel pays vient l’ancêtre du croissant ?', '["La France", "La Turquie", "L’Autriche", "L’Italie"]', 2, 'Le kipferl viennois, d’où le mot « viennoiserie ».'),
  ('gourmandises', 3, 'Pour un botaniste, la tomate est…', '["Un légume", "Un fruit", "Une racine", "Une fleur"]', 1, 'Comme la courgette et l’aubergine : elle contient les graines de la plante.'),
  ('gourmandises', 4, 'Quelle épice est la plus chère au poids ?', '["La vanille", "La cardamome", "Le poivre", "Le safran"]', 3, 'Il faut cueillir à la main environ 150 fleurs pour un seul gramme.'),
  ('gourmandises', 5, 'D’où vient le kiwi, à l’origine ?', '["De Chine", "De Nouvelle-Zélande", "Du Brésil", "D’Australie"]', 0, 'Il a pris le nom de l’oiseau quand la Nouvelle-Zélande l’a exporté.'),
  ('gourmandises', 6, 'Quel est l’ingrédient principal du houmous ?', '["Les lentilles", "Les fèves", "Les pois chiches", "Le sésame"]', 2, 'En arabe, « houmous » veut justement dire « pois chiche ».'),
  ('gourmandises', 7, 'Quel aliment peut se garder des années sans pourrir ?', '["Le beurre", "Le miel", "Le pain", "Le yaourt"]', 1, 'Très sucré et pauvre en eau, il ne laisse guère de chance aux microbes.'),
  ('gourmandises', 8, 'Quelle herbe donne son goût au pistou ?', '["Le persil", "La menthe", "La coriandre", "Le basilic"]', 3, 'Son cousin italien, le pesto, y ajoute des pignons.'),

  ('sciences', 1, 'Combien de cœurs a une pieuvre ?', '["Un", "Deux", "Trois", "Huit"]', 2, 'Deux pour les branchies, un pour le reste du corps. Et son sang est bleu.'),
  ('sciences', 2, 'Quelle est la planète la plus chaude du système solaire ?', '["Vénus", "Mercure", "Mars", "Jupiter"]', 0, 'Son atmosphère piège la chaleur : environ 460 °C, plus que Mercure.'),
  ('sciences', 3, 'Quel gaz est le plus abondant dans l’air ?', '["L’oxygène", "L’azote", "Le gaz carbonique", "L’hydrogène"]', 1, '78 % d’azote, 21 % d’oxygène.'),
  ('sciences', 4, 'Combien de temps met la lumière du Soleil pour nous parvenir ?', '["Une seconde", "Huit minutes", "Une heure", "Un jour"]', 1, 'On voit donc toujours le Soleil tel qu’il était huit minutes plus tôt.'),
  ('sciences', 5, 'Quel est l’os le plus long du corps humain ?', '["Le tibia", "L’humérus", "La clavicule", "Le fémur"]', 3, 'Environ un quart de la taille d’une personne.'),
  ('sciences', 6, 'Quel métal a pour symbole Au ?', '["L’argent", "L’aluminium", "L’or", "Le cuivre"]', 2, 'Du latin aurum.'),
  ('sciences', 7, 'Quel mammifère vole vraiment, en battant des ailes ?', '["La chauve-souris", "L’écureuil volant", "Le lémurien", "Le phalanger"]', 0, 'Les autres planent ou sautent.'),
  ('sciences', 8, 'Au sommet de l’Everest, l’eau bout à environ…', '["120 °C", "100 °C", "90 °C", "70 °C"]', 3, 'Plus la pression est faible, plus l’eau bout tôt.'),

  ('mots', 1, 'Que collectionne un philatéliste ?', '["Des papillons", "Des timbres", "Des pièces", "Des cartes"]', 1, 'Pour les pièces et les médailles, c’est un numismate.'),
  ('mots', 2, 'Comment s’appelle un mot qui se lit dans les deux sens ?', '["Un anagramme", "Un oxymore", "Un acronyme", "Un palindrome"]', 3, 'Comme kayak, radar ou ressasser.'),
  ('mots', 3, 'Quel nom est masculin au singulier et souvent féminin au pluriel ?', '["Orgue", "Orage", "Orchestre", "Orteil"]', 0, 'Un orgue ancien, de grandes orgues. Amour et délice font pareil.'),
  ('mots', 4, 'Quel mot vient de l’arabe ?', '["Fenêtre", "Kayak", "Algèbre", "Saucisse"]', 2, 'De al-jabr, dans le titre d’un traité du neuvième siècle.'),
  ('mots', 5, 'Comment s’appelle le petit du lièvre ?', '["Le lapereau", "Le levraut", "Le lévrier", "Le marcassin"]', 1, 'Le lapereau est le petit du lapin.'),
  ('mots', 6, 'Quelle lettre est la plus fréquente en français ?', '["Le A", "Le S", "Le T", "Le E"]', 3, 'Georges Perec a pourtant écrit tout un roman sans elle : La Disparition.'),
  ('mots', 7, 'Quel est le cri de la cigogne ?', '["Elle craquette", "Elle hulule", "Elle glousse", "Elle jacasse"]', 0, 'Elle fait claquer son bec. On dit aussi qu’elle claquette.'),
  ('mots', 8, 'Que fait quelqu’un qui pose un lapin ?', '["Il cuisine", "Il chasse", "Il ne vient pas au rendez-vous", "Il ment"]', 2, 'Et la personne qui attend, elle, poireaute.');
