# 002 : catalogue

- Statut : validée (4 décembre 2026)
- Lot : 1

## Contexte

Trouver vite un motif parmi plusieurs dizaines, par son nom, sa traduction ou son aire, au doigt comme à la souris.

## Critères d’acceptation

- [ ] Grille de cartes : tracé sur fond clair, nom d’origine, traduction s’il y en a une, aire (et île) ; 2 colonnes à 320 px, jusqu’à 6 sur grand écran.
- [ ] Recherche instantanée insensible aux accents, à la casse, à l’okina et à l’apostrophe (« poii » trouve « po’i’i », « crabe » trouve « pakiei ») sur le nom, les autres noms, la traduction et l’île.
- [ ] Filtres combinables : aire (Marquises, Polynésie, Nouvelle-Calédonie, Vanuatu), île, type (figure humaine, visage et yeux, animal, végétal, objet, géométrique), support (tatouage, bois, pierre, bambou, tapa, sable) ; nombre de résultats affiché ; « Effacer les filtres ».
- [ ] Carte schématique du Pacifique occidental : un clic sur une aire la filtre ; l’aire active est marquée autrement que par la couleur seule.
- [ ] Mes motifs apparaissent dans le catalogue avec un badge « Mon motif » (filtre « Bibliothèque : publique, la mienne »).
- [ ] Aucun résultat : message qui dit quoi changer, sans illustration bouche-trou.

## Vérification

Vitest : normalisation de recherche, combinaison des filtres. Playwright : recherche « crabe », filtre aire puis île, carte.

## Hors périmètre

Recherche par dessin (reconnaissance d’un motif dessiné).
