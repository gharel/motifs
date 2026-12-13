# 029 : recherche de variantes par la forme

- Statut : livrée (12 décembre 2026)
- Lot : bibliothèque personnelle

## Contexte

L’utilisateur va ajouter à Mes motifs des sculptures et des tatouages photographiés. Avant de créer une entrée, il faut savoir si le motif existe déjà (corpus ou contenu privé) : dans ce cas il devient une variante de cette entrée. Le nom ne suffit pas (une photo n’a pas de nom) : on compare les formes.

## Critères d’acceptation

- [x] `src/coeur/similarite.ts`, sans dépendance : empreinte 64 × 64 d’un tracé (polylignes, règle evenodd ou nonzero) ou d’un masque binaire, cadrée sur l’encre, proportions gardées.
- [x] Score de 0 à 1 (cosinus des orientations de bords et de l’image floutée), le meilleur des huit symétries (rotations d’un quart de tour, miroirs) : une photo tournée ou retournée retrouve son motif.
- [x] Un motif comparé à lui-même vaut 1 ; un cercle plein et une croix fine valent nettement moins qu’un cercle et un cercle un peu décalé.
- [x] Outil `outils/variantes/chercher.ts` (Node 24) : pour chaque SVG ou sauvegarde `.motifs.json` donné, les cinq entrées les plus proches (une suggestion par entrée, sa variante la plus proche) du corpus, et du contenu privé si `MOTIFS_MOT_DE_PASSE` est fourni (jamais écrit sur disque en clair) ; option `--planche fichier.html` pour voir côte à côte.
- [x] Mesure sur le corpus : pour chaque motif d’une entrée à plusieurs variantes, part des cas où une autre variante de l’entrée est dans ses trois plus proches (rappel à 3), notée ici.
- [x] L’outil propose, l’utilisateur décide : jamais de regroupement automatique.

## Vérification

Tests Vitest du cœur ; mesure du rappel sur le corpus.

## Hors périmètre

Suggestion dans l’appli quand on ajoute une photo (plus tard, le cœur le permet) ; détourage des photos (chaîne de relevé).

## Notes de livraison

- Premier essai (Dice tolérant sur la silhouette 32 × 32) : rappel à 3 de 28 %, et 70 s par passe. Retenu : orientations des bords (cases 8 × 8, 9 classes) et image floutée, 64 × 64, cosinus.
- Rappel mesuré sur les 265 motifs du corpus dont l’entrée a plusieurs variantes (titres descriptifs exclus) : 53 % à 3 entrées, 56 % à 5. Avec le contenu privé (1 035 motifs) : 38 % à 5. Les échecs examinés sont surtout des dessins réellement différents sous un même nom (Warup, Wap, ka’ake de Handy et de Linton) : la forme ne peut pas les réunir, d’où la décision laissée à l’utilisateur.
- Un motif en miroir retrouve son original à 100 %.
- 13 décembre : les dessins d’objets debout (sagaies, casse-têtes) étaient rapprochés de frises couchées. Ajouts : facteur de proportions (rapport largeur sur hauteur, puissance 0,25), option `--droit` (pas de quart de tour, miroirs et demi-tour gardés) et `--aire`. Rappel à 3 : 53 % avec `--droit`, 50 % avec les rotations.
