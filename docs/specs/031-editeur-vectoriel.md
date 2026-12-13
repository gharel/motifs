# 031 : éditeur vectoriel de motifs

- Statut : livrée (13 décembre 2026)
- Lot : bibliothèque personnelle

## Contexte

Aujourd’hui un motif personnel naît d’une photo ou d’un SVG (spec 009) ; on ne peut ni dessiner un motif de zéro, ni reprendre un tracé (fermer un trait cassé, retirer une tache, ajouter une bordure, symétriser). L’utilisateur, sculpteur, veut créer ses motifs et retoucher ceux qui existent, tous étant déjà vectoriels.

## Critères d’acceptation

Accès
- [x] Mes motifs : bouton « Créer un motif » (à côté d’« Importer un motif ») qui ouvre l’éditeur vide (`#/editeur`).
- [x] Fiche d’un motif personnel : « Éditer le tracé » ouvre l’éditeur sur ce motif (`#/editeur/<id>`) ; l’enregistrement le met à jour en place.
- [x] Fiche d’un motif du corpus : « Éditer une copie » ouvre l’éditeur sur une copie ; l’enregistrement crée un motif personnel « d’après » (nom, aire, type, supports, techniques et statut d’usage repris, source citée dans `sourceLibre`) ; le motif du corpus n’est jamais modifié. Statut d’usage gardé : l’alerte de la fiche d’origine reste.
- [x] Contenu privé (Te Patutiki, pétroglyphes protégés) : édité en place, et une copie garde un identifiant privé, pour que « Retirer » l’emporte aussi.

Dessin (plan de travail carré, grille, magnétisme à la grille ou aux points, zoom et déplacement à la molette, au pincement et aux deux doigts)
- [x] Outils : sélection ; points (déplacer, ajouter, supprimer un point ; simplifier une forme trop dense) ; trait à main levée d’épaisseur réglable ; ligne et ligne brisée épaisses ; cercle et anneau ; ellipse ; rectangle (coins arrondis possibles) ; polygone régulier (triangle, losange…) ; spirale (tours, épaisseur).
- [x] Chaque forme est « encre » ou « creux » (le creux efface ce qui est dessous : pour percer un œil, une gorge).
- [x] Sélection : déplacer, redimensionner, tourner, retourner (miroir horizontal ou vertical), dupliquer, supprimer, avancer ou reculer dans l’ordre.
- [x] Symétries vivantes : miroir vertical, horizontal, les deux, ou répétition autour du centre (2 à 12 fois) ; ce qu’on dessine est recopié à mesure.
- [x] Annuler et rétablir (Ctrl+Z, Ctrl+Maj+Z et boutons), au moins 50 pas.
- [x] Motif existant : son tracé arrive comme une forme, découpée en contours qu’on sélectionne un par un (déplacer, supprimer, modifier les points).

Enregistrement
- [x] Le tracé enregistré reste au format de l’appli (un seul chemin pair-impair, viewBox serrée) : les formes sont rendues sur l’appareil en grande résolution puis vectorisées comme une photo (spec 009, même réglages) ; frises, gabarits, calque et recherche de variantes le lisent sans changement.
- [x] Les formes elles-mêmes sont gardées avec le motif (champ `edition`, version 1) : rouvrir l’éditeur les retrouve telles quelles. Sauvegarde, restauration et ajout depuis un fichier les transportent.
- [x] Fiche à remplir à l’enregistrement comme à l’import (nom, aire, type, supports, note) ; quitter avec des changements non enregistrés demande confirmation.

Interface
- [x] Barre d’outils au trait (icônes Lucide, libellés accessibles), panneau des réglages de l’outil ; sur téléphone, outils au-dessus du plan sur une ligne qu’on fait glisser (les onglets de l’appli occupent le bas), contrôles de 44 px.
- [x] Clavier : V sélection, A points, B trait, Suppr, flèches pour déplacer, Échap pour désélectionner.
- [x] 320, 390, 820 et 1440 px, clair et sombre, axe-core sans violation, aucun débordement horizontal.

## Vérification

Cœur testé (Vitest) : formes → chemins (cercle, anneau, spirale, polygone, rectangle arrondi, trait épais), transformations et symétries, découpe d’un tracé en contours, simplification, pile d’annulation, sérialisation de `edition`. Navigateur (Playwright, son coupé) : créer un motif avec deux formes et un creux, l’enregistrer, le rouvrir ; éditer une copie d’un motif du corpus ; axe-core.

## Hors périmètre

Opérations booléennes exactes en vectoriel (l’union se fait au rendu) ; courbes de Bézier à poignées (les points sont reliés en ligne, la spirale et les cercles sont calculés) ; texte ; couleurs ; dessin à plusieurs.

## Notes de livraison

- Rendu à l’écran par un masque SVG (l’encre en blanc, le creux en noir, dans l’ordre des formes) ; enregistrement par une toile de 1 600 px puis la vectorisation de la spec 009 : un trait de moins de 0,6 unité du plan peut disparaître.
- Un tracé existant arrive en contours simplifiés à 0,8 unité près (sur 1 000) ; une spirale dans une couronne d’Archambault donne une seule forme d’environ 900 points, qu’on peut alléger encore avec « Simplifier ».
- Points : les lignes entre points sont droites (pas de poignées de Bézier).
- « Quitter sans enregistrer ? » est demandé pour les liens de l’appli et à la fermeture de l’onglet, pas pour le bouton Précédent du navigateur.
- Vérifié dans Chromium (son coupé) : anneau, œil en creux, spirale en miroir, trait, annuler et rétablir, retournement, enregistrement puis réouverture (5 formes retrouvées), copie d’un motif du corpus (statut d’usage `kanak` et aire gardés, source « D’après… »), confirmation en quittant ; axe-core sans violation et sans débordement à 320, 390, 820 et 1440 px, clair et sombre. Pas essayé au doigt sur un vrai téléphone.
