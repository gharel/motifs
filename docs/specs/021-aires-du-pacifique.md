# 021 : aires nouvelles et carte redessinée

- Statut : livrée le 5 décembre 2026 (demande de l’utilisateur du 5 décembre 2026 : « Ajoute des motifs Maori, Fidji et autres si tu trouves », « revois la forme de la Nouvelle-Calédonie, trop carrée »)
- Lot : 6

## Contexte

Le corpus s’arrêtait à quatre aires (Marquises, Polynésie, Nouvelle-Calédonie, Vanuatu). L’utilisateur veut aussi l’art maori, les Fidji et d’autres archipels du Pacifique, quand des ouvrages du domaine public les montrent. La carte des aires dessinait la Grande Terre comme un parallélogramme, et chaque aire comme un rectangle (ADR 0006).

## Critères d’acceptation

- [x] Une aire n’entre dans l’appli que si elle a au moins un motif relevé : pas de puce vide. Aires possibles : Nouvelle-Zélande (art maori), Fidji, Tonga, Samoa, îles Cook, Hawaï, Rapa Nui.
- [x] Chaque aire nouvelle a son fichier `src/donnees/<aire>.json` et sa configuration de relevé `outils/releves/aires/<aire>.json`, son nom, son adjectif, sa couleur de données (toujours doublée du nom), sa puce dans le catalogue et dans Apprendre, sa zone sur la carte, ses textes d’usage dans `usages.json`, et ses organisations vérifiées dans Repères quand on en trouve.
- [x] L’aire « Polynésie » s’affiche « Polynésie française » (hors Marquises) : à côté de Tonga, Samoa ou Hawaï, « Polynésie » seul serait ambigu. Son identifiant interne `polynesie` ne change pas.
- [x] Carte : contours réels des îles (Natural Earth 1:10 m, domaine public), projection équirectangulaire, îles grossies autour de leur centre (sauf la Nouvelle-Zélande, assez grande), positions réelles. La Grande Terre a sa forme allongée, avec les îles Loyauté et l’île des Pins. Chaque aire est une zone ovale orientée selon son archipel, touchable (au moins 18 px de rayon), avec son nom.
- [x] L’atelier signale une frise qui mélange des aires, nouvelles comprises (déjà générique).
- [x] Les règles de contenu valent pour toutes les aires : aucun sens sans source, nom tel que la source l’écrit, île seulement si la source la donne, aucun reste humain (têtes conservées, crânes), pas de moko maori (propre à une personne), pas de signes rongorongo (une écriture).

## Vérification

Test du corpus étendu aux nouveaux fichiers (champs, sources, usages, photos). Test d’interface : chaque aire du corpus a une puce, une zone de carte et un texte d’usage. axe-core sans violation et sans débordement à 320, 390, 820 et 1440 px, clair et sombre ; capture de la carte.

## Hors périmètre

Mélanésie hors Vanuatu et Nouvelle-Calédonie (îles Salomon, Papouasie-Nouvelle-Guinée) ; Micronésie ; Wallis-et-Futuna tant qu’aucune source libre n’est trouvée.

## Notes de livraison

- 683 motifs (309 de plus) : sept aires nouvelles, Nouvelle-Zélande 35, Fidji 33, Tonga 21, Samoa 39, îles Cook 15, Hawaï 38, Rapa Nui 28 ; et 100 ajouts aux quatre premières (Nouvelle-Calédonie +48 dont chambranles, masques, haches à disque, massues et idoles de l’*Atlas* Sarasin 1929 ; Marquises +32 ; Vanuatu +10 ; Polynésie française +10). Sources nouvelles : Hamilton 1896, Brigham 1911, Thomson 1891, Williams 1837, Hiroa 1930. Le détail des planches retenues et écartées est dans `outils/releves/README.md`.
- Samoa passe en `accord-coutumier` : la loi samoane sur le droit d’auteur (Copyright Act 1998, article 29) protège les expressions culturelles traditionnelles ; l’avertissement avant export a désormais un texte par aire (`avantExport` dans `usages.json`). Îles Cook : la loi de 2013 sur les savoirs traditionnels ne vaut que pour les savoirs enregistrés, d’où `patrimoine-vivant` avec mention de la loi.
- Carte : `outils/carte/carte.py` écrit `src/vues/carte-aires.ts` (320 × 255 unités, îles grossies trois fois, zones ovales par analyse en composantes principales) ; la vue ne garde que la boîte des aires présentes.
- Le catalogue range les motifs dans l’ordre des aires (premières aires d’abord), plus dans l’ordre alphabétique des fichiers.
- Poids : 5,1 Mo de données JS (2 Mo compressés) et 261 photographies (environ 6,6 Mo), toutes mises en cache hors ligne au premier chargement.
- Vérifié : 767 tests Vitest, construction, captures du catalogue, de la carte et de fiches (Nouvelle-Zélande, Samoa, Nouvelle-Calédonie). axe-core sans violation et sans débordement sur 38 écrans (27 habituels et 11 des aires nouvelles) à 320, 390, 820 et 1440 px, clair et sombre. Catalogue mesuré à 390 px, processeur ralenti quatre fois : 2 à 3,5 s pour s’afficher, 0,6 à 2,5 s pour se redessiner après un filtre (683 cartes d’un coup, sans pagination). Pas encore essayé sur un vrai téléphone ni imprimé.
