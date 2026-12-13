# 030 : ajouter des motifs depuis un fichier

- Statut : livrée (13 décembre 2026)
- Lot : bibliothèque personnelle

## Contexte

« Restaurer » (spec 001) remplace toutes les données. Pour verser dans Mes motifs un lot préparé à part (dessins de Raymond, carnet de croquis, casse-têtes, tatouages), il faut un import qui ajoute sans rien effacer.

## Critères d’acceptation

- [x] Réglages, Sauvegarde : bouton « Ajouter depuis un fichier » à côté de « Restaurer », même format `.motifs.json`, même vérification (un fichier abîmé est refusé avec sa raison, rien ne change).
- [x] Les motifs, frises, pièces, photos et profondeurs du fichier sont ajoutés ; un élément dont l’identifiant existe déjà est mis à jour, les autres données restent. Les réglages de l’appareil ne changent pas.
- [x] Une confirmation annonce avant l’ajout le nombre de nouveaux éléments et de mises à jour (`bilanAjout`, cœur testé) ; le résultat s’affiche et s’annonce aux lecteurs d’écran.
- [x] Les motifs ajoutés apparaissent aussitôt dans Mes motifs.

## Vérification

Tests Vitest de `bilanAjout` ; essai dans le navigateur avec un fichier de 428 motifs ajouté à des motifs existants ; axe-core sur Réglages.

## Hors périmètre

Fusion champ par champ d’un même motif (le fichier l’emporte) ; choix motif par motif.

## Notes de livraison

- Essai dans Chromium : 428 motifs ajoutés (« 428 nouveau(x) »), puis le même fichier une seconde fois (« 0 nouveau(x), 428 mis à jour »). Réglages sans violation axe ni débordement à 320, 390, 820 et 1440 px, clair et sombre. Pas encore essayé sur le téléphone.
