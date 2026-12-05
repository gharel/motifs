# 019 : filtre par technique

- Statut : validée (demande de l’utilisateur du 5 décembre 2026)
- Lot : 6

## Contexte

Le sculpteur cherche d’abord selon la technique : un motif de tatouage, une sculpture entière (tiki, flèche faîtière, tambour), un décor gravé sur un objet, un pétroglyphe. Le filtre « support » mêlait la technique (tatouage) et la matière (bois, pierre) ; le filtre « type » décrit le sujet (figure humaine, animal…).

## Critères d’acceptation

- [ ] Chaque motif du corpus a une ou plusieurs techniques parmi : tatouage, sculpture (la pièce sculptée en entier : tiki, statue, pommeau, flèche faîtière, tambour), gravure (décor incisé, en creux ou en bas-relief sur la surface d’un objet), pétroglyphe, peinture, dessin sur le sable. Un test refuse un motif sans technique ou avec une technique inconnue.
- [ ] La technique vient de la source : une figure que la source donne pour la gravure et le tatouage porte les deux.
- [ ] Catalogue : filtre « Technique » en premier, combinable avec les autres ; il ne propose que les techniques présentes ; il est gardé dans l’adresse (`technique=`).
- [ ] Le filtre « type » s’appelle « Sujet » ; le filtre « support » s’appelle « Matière » et ne propose plus que des matières (bois, pierre, os, bambou, tapa).
- [ ] Fiche : la technique s’affiche en badge, avant la matière.
- [ ] Les motifs personnels n’ont pas de technique : ils sortent dès qu’un filtre de technique est choisi.

## Vérification

Vitest : filtre par technique combiné, motif sans technique ; test du corpus (technique obligatoire et connue). Capture du catalogue à 320 et 1440 px, axe-core.

## Hors périmètre

Choisir la technique d’un motif personnel à l’import.
