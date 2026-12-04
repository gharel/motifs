# 008 : calque à l’écran

- Statut : validée (4 décembre 2026)
- Lot : 3

## Contexte

Sans imprimante : poser une feuille sur la tablette et décalquer le motif affiché à la taille réelle.

## Critères d’acceptation

- [ ] Calibrage dans Réglages : ajuster un rectangle à l’écran à une carte bancaire (85,60 × 53,98 mm, norme ISO/CEI 7810) ; valeur gardée par appareil.
- [ ] Mode calque plein écran : motif, frise ou développé à l’échelle 1, fond blanc, trait noir ; déplacement au doigt, rotation par pas de 90°, repère de la partie visible sur l’ensemble.
- [ ] Écran maintenu allumé pendant le calque quand le navigateur le permet (Wake Lock) ; sinon une phrase le dit.
- [ ] Verrou contre les touches involontaires (appui long pour déverrouiller).
- [ ] Sans calibrage, le calque le demande avant de s’ouvrir.

## Vérification

Vitest : conversion mm → pixels CSS selon le calibrage. À la main sur tablette : carte posée sur le rectangle, puis 50 mm mesurés à la règle sur un motif affiché.

## Hors périmètre

Projection sur la pièce par vidéoprojecteur (possible avec le même mode, non outillée).
