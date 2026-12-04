# 010 : carnet de pièces

- Statut : validée (4 décembre 2026)
- Lot : 4

## Contexte

Suivre chaque sculpture de l’idée à la finition : bois, mesures, motifs, avancement en photos, temps passé.

## Critères d’acceptation

- [ ] Liste des pièces (photo la plus récente, nom, essence, étape, heures) triable par date ou étape.
- [ ] Pièce : nom, essence (liste et saisie libre), provenance du bois, dimensions (hauteur, diamètres ou largeur et épaisseur), étape (idée, dégrossi, taille, finition, terminée), destination (pour moi, cadeau, commande), notes.
- [ ] Motifs et frises liés, avec lien vers l’atelier et le gabarit.
- [ ] Photos d’avancement datées (compressées sur l’appareil en WebP à 1600 px), en frise chronologique.
- [ ] Journal des heures : séance avec date et durée (ou chronomètre démarré à l’atelier), total par pièce.
- [ ] Tout est inclus dans la sauvegarde.

## Vérification

Vitest : totaux d’heures, compression (taille maximale). Playwright : créer une pièce, ajouter une photo, une séance, un motif.

## Hors périmètre

Facturation, devis, stock de bois.
