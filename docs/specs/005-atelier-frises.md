# 005 : atelier de frises

- Statut : validée (4 décembre 2026)
- Lot : 2

## Contexte

Les motifs se taillent rarement seuls : bandes autour d’un manche, d’un tiki, d’un bord de plat. L’atelier compose une bande à partir d’un ou plusieurs motifs.

## Critères d’acceptation

- [ ] Séquence de 1 à 6 motifs (ajout depuis le catalogue ou la fiche, ordre modifiable, retrait).
- [ ] Hauteur de bande en mm ; chaque motif mis à cette hauteur en gardant ses proportions.
- [ ] Répétition : longueur voulue ou nombre de répétitions ; espacement en mm.
- [ ] Symétries : translation, miroir alterné, retournement alterné (haut-bas), demi-tour alterné ; aperçu immédiat.
- [ ] Filets de bordure : aucun, un ou deux, en haut et en bas, épaisseur et écart en mm.
- [ ] Positif ou négatif (inversion du noir et du blanc dans la bande).
- [ ] Si la frise réunit des motifs de plusieurs aires, une alerte le dit (« Cette frise mélange des motifs marquisiens et kanak. ») sans empêcher de continuer.
- [ ] Enregistrer la frise (nom), la rouvrir, la lier à une pièce du carnet.

## Vérification

Vitest : placement (positions, échelles, symétries) en fonction pure ; longueur totale exacte au dixième de mm. Playwright : composer, inverser, enregistrer, rouvrir.

## Hors périmètre

Remplissage de surfaces libres (pavage en deux dimensions) : plus tard.
