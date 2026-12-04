# 007 : gabarit à l’échelle

- Statut : validée (4 décembre 2026)
- Lot : 3

## Contexte

Passer du motif au bois : un gabarit imprimé à la taille réelle, en plusieurs feuilles si besoin, qu’on assemble puis qu’on reporte au papier carbone ou qu’on colle sur la pièce.

## Critères d’acceptation

- [ ] Depuis une fiche, une frise ou un développé : taille voulue (largeur ou hauteur en mm, ou échelle), format (A4, A3, Lettre), orientation, recouvrement (10 mm par défaut).
- [ ] Aperçu du découpage en feuilles avec leur nombre (« 6 feuilles A4, 2 × 3 »).
- [ ] PDF vectoriel : une page par feuille, repères de collage dans le recouvrement, numéro « ligne-colonne », plan d’assemblage en première page, **règle de contrôle de 50 mm** sur chaque feuille avec la consigne « Imprimer à 100 % (taille réelle) ».
- [ ] Styles : plein (noir = à creuser), contour seul (épaisseur réglable), positif ou négatif ; axes de symétrie et repère de centre en option.
- [ ] Pied de chaque feuille : nom du motif, aire, source (« Handy 1922, pl. XX, B, f »).
- [ ] Avant l’export d’un motif dont le statut d’usage demande un accord coutumier, l’avertissement de l’ADR 0003 s’affiche une fois par motif et par session.
- [ ] Exports SVG (une seule pièce à l’échelle, en mm) et PNG à 300 ppp.

## Vérification

Vitest : tuilage (nombre de feuilles, recouvrements, coordonnées), écriture PDF. Contrôle local par PyMuPDF : nombre de pages, taille en points, chemins présents. À la main : impression à 100 %, règle de contrôle mesurée à 50 mm.

## Hors périmètre

Pilotage d’un traceur ou d’une découpe numérique (le SVG en mm suffit pour l’importer).
