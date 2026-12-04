# 009 : mes motifs

- Statut : validée (4 décembre 2026)
- Lot : 4

## Contexte

Le sculpteur relève lui-même des motifs (pétroglyphe, objet de musée, dessin d’un aîné) et veut les mêmes outils que pour le corpus, en privé.

## Critères d’acceptation

- [ ] Import d’une photo (appareil photo ou fichier) ou d’un SVG.
- [ ] Photo : recadrer, redresser (quatre coins), seuil réglable avec aperçu, gommer des zones, retirer les petites taches (taille réglable), puis vectoriser sur l’appareil (imagetracerjs, ADR 0004) ; moins de 3 s pour une photo ramenée à 1600 px.
- [ ] Fiche : nom, aire (dont « Autre »), île, type, supports, source libre (« relevé personnel, musée de… »), note ; la source est demandée mais pas imposée.
- [ ] Le motif vit dans IndexedDB, n’est jamais envoyé, apparaît dans le catalogue avec le badge « Mon motif » et sert à l’atelier, au gabarit et au calque.
- [ ] Modifier, dupliquer, supprimer (confirmation) ; inclus dans la sauvegarde.

## Vérification

Vitest : nettoyage (composantes trop petites retirées), vectorisation d’une image de test connue. Playwright : import d’une image, tracé, fiche, présence dans le catalogue.

## Hors périmètre

Verser un motif personnel au corpus public (possible à la main par une issue GitHub).
