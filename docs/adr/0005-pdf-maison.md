# 0005 : écriture des PDF sans bibliothèque

- Statut : accepté (4 décembre 2026)

## Contexte

Le gabarit doit être un PDF vectoriel exact (taille réelle, remplissage pair-impair, plusieurs pages, texte de pied en français). Les bibliothèques courantes pèsent de 300 ko à 1 Mo et ne gèrent pas toutes la règle pair-impair.

## Décision

Un module `src/coeur/pdf.ts` écrit le PDF directement : pages en points (1 mm = 72/25,4 pt), chemins SVG convertis (quadratiques en cubiques), opérateurs `m l c h f*` et `S`, police Helvetica standard (aucune police embarquée) en WinAnsiEncoding pour les accents français, table des références croisées calculée.

## Conséquences

- Zéro dépendance, quelques ko.
- Tests : structure du fichier, dimensions des pages, contrôle de lecture par PyMuPDF en local.
- Pas de caractères hors WinAnsi dans les pieds de page (l’okina devient une apostrophe dans le PDF seulement).
