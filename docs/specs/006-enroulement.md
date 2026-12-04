# 006 : enroulement sur la pièce

- Statut : validée (4 décembre 2026)
- Lot : 2

## Contexte

Une frise qui fait le tour d’une pièce ronde doit tomber juste à la jointure, et une pièce qui s’affine demande un gabarit courbe (développé de cône), pas un rectangle.

## Critères d’acceptation

- [ ] Cylindre : diamètre ou circonférence mesurée ; l’appli propose le nombre entier de répétitions le plus proche et ajuste au choix l’espacement ou l’échelle (écart affiché en mm et en %).
- [ ] Cône tronqué : diamètre en haut, en bas et hauteur de la bande ; développé exact en secteur d’anneau (rayons et angle affichés), motifs déformés le long de l’arc.
- [ ] Profil mesuré : 2 à 8 circonférences relevées à des hauteurs données ; bandes coniques successives raccordées.
- [ ] Aperçu de la frise posée sur la pièce (vue de face, tournable).
- [ ] Le développé part vers le gabarit (007) et le calque (008) avec son repère de jointure.

## Vérification

Vitest : développé du cône (génératrice, rayons intérieur et extérieur, angle = π × diamètre ÷ rayon), cylindre comme cas limite, jointure fermée à 0,1 mm près, profil à plusieurs bandes. Contrôle à la main : gabarit imprimé enroulé sur un tube de diamètre connu.

## Hors périmètre

Surfaces à double courbure (sphère, selle) : impossibles à mettre à plat sans déformation, hors version 1.
