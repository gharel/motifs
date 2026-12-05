# 022 : catalogue affiché par lots

- Statut : livrée le 5 décembre 2026 (demande de l’utilisateur du 5 décembre 2026 : « accélère-le sans dégrader la qualité des images »)
- Lot : 6

## Contexte

Avec 683 motifs, le catalogue construit 683 cartes et 11 000 nœuds d’un coup et demande les 261 photographies dès l’ouverture : 2 à 3,5 s pour s’afficher sur un téléphone moyen simulé (processeur ralenti quatre fois), jusqu’à 0,9 s pour se redessiner après chaque lettre tapée. La liste des planches d’atelier fait de même.

## Critères d’acceptation

- [x] Le catalogue n’affiche d’abord qu’un lot de cartes (assez pour remplir deux écrans à toutes les largeurs) ; le lot suivant s’ajoute avant que le bas de la liste n’arrive à l’écran, sans bouton ni saut visible. Le compteur dit toujours le nombre total de motifs trouvés.
- [x] Changer un filtre ou la recherche repart du premier lot, sans garder les lots du filtre précédent.
- [x] Au clavier, la tabulation atteint toutes les cartes : quand le focus arrive sur la dernière carte affichée, le lot suivant est déjà là.
- [x] Même chose pour la liste des motifs des planches d’atelier ; les motifs déjà choisis restent cochés quel que soit le lot.
- [x] La boîte « Ajouter un motif » de l’atelier montre tous les motifs par lots (elle s’arrêtait aux 120 premiers).
- [x] Les images ne changent pas : mêmes fichiers, même définition, même rendu dans les cartes et sur les fiches.
- [x] Les tracés du corpus sont réécrits en commandes relatives à la construction (le paquet JS est fait à 89 % de tracés) : même tracé au point près, vérifié sur tout le corpus ; les fichiers `src/donnees/` et la chaîne de relevé ne changent pas.
- [x] Mesure à 390 px, processeur ralenti quatre fois : catalogue affiché et filtre appliqué au moins deux fois plus vite qu’avant.

## Vérification

Test du cœur : découpage en lots (premier lot, lot suivant, fin de liste, liste vide) ; réécriture relative identique à l’original, commande par commande, pour chaque motif du corpus. Mesure avant et après avec le même script (`ScriptDuration`, mise en page, nombre de nœuds, temps d’affichage et de filtre). axe-core sans violation et sans débordement à 320, 390, 820 et 1440 px, clair et sombre ; capture du catalogue défilé jusqu’en bas.

## Hors périmètre

Vignettes réduites ou photos recompressées (refusé : pas de perte de qualité) ; chargement des données par aire à la demande ; liste virtuelle qui retire les cartes déjà passées.

## Notes de livraison

- `src/coeur/lots.ts` (lots de 24) et `src/vues/lots.ts` (`remplirParLots`) : la dernière carte affichée est observée (`IntersectionObserver`, 1 600 px de marge) ; le lot suivant arrive avant d’être vu. Catalogue, planches d’atelier et boîte « Ajouter un motif » (qui défile en elle-même : elle sert de racine). Planches : cocher une case ne redessine plus la grille, les coches sont mises à jour sur place.
- `versRelatif` (`src/coeur/chemin.ts`) et le greffon `motifs-traces-relatifs` de `vite.config.ts` : paquet JS de 5,1 à 3,4 Mo, de 2 à 1,1 Mo compressé. Rendu des fiches comparé au site en ligne au pixel près (cinq tracés : identiques).
- Mesures à 390 px, processeur ralenti quatre fois, médiane de cinq essais : plus grand élément affiché 3,3 s → 1,4 s ; page chargée 4,8 s → 1,6 s ; tout réafficher après un filtre 0,8 s → 0,18 s ; 11 223 → 1 627 nœuds au départ. Machine chargée pendant les mesures : chiffres bruités, rapports nets.
- Recherche du navigateur (Ctrl+F) : elle ne trouve que les cartes déjà affichées ; la recherche du catalogue, elle, porte sur tout le corpus.
- Vérifié : 774 tests, défilement jusqu’aux 683 cartes, filtre qui repart du premier lot, 70 tabulations (focus sur la 71ᵉ carte), case cochée dans le 3ᵉ lot des planches sans saut de défilement, 683 motifs dans la boîte de l’atelier. axe-core sans violation et sans débordement sur 38 écrans à 320, 390, 820 et 1440 px, clair et sombre. Pas essayé sur un vrai téléphone.
