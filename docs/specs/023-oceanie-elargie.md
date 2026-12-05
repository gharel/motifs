# 023 : toute l’Océanie (Polynésie, Mélanésie, Micronésie)

- Statut : livrée le 5 décembre 2026 (demande de l’utilisateur du 5 décembre 2026 : « Continue la recherche de motifs, Wallis-et-Futuna et Salomon, étends à toute la Polynésie, Mélanésie et Micronésie »)
- Lot : 6

## Contexte

La spec 021 s’arrêtait à onze aires et laissait hors périmètre les îles Salomon, la Papouasie-Nouvelle-Guinée, la Micronésie et Wallis-et-Futuna. L’utilisateur veut tout le Pacifique insulaire, quand des ouvrages du domaine public le montrent (ADR 0006 : une aire par culture, mêmes règles).

## Critères d’acceptation

- [x] Aires possibles, chacune seulement avec au moins un motif relevé :
  - Polynésie : Wallis-et-Futuna, Tuvalu, Tokelau, Niue, Rotuma ; Polynésie française élargie (Tuamotu, Mangareva, Australes, Société).
  - Mélanésie : îles Salomon (Santa Cruz comprise), Papouasie-Nouvelle-Guinée (Bougainville, archipel Bismarck et Massim compris), détroit de Torres.
  - Micronésie : Palaos, Carolines (Yap, Chuuk, Pohnpei, Kosrae), Mariannes, îles Marshall, Kiribati, Nauru.
- [x] Chaque aire a ses fichiers de données et de relevé, son nom, sa couleur doublée du nom, sa puce, sa zone sur la carte (étendue vers l’ouest et le nord pour la Nouvelle-Guinée et la Micronésie), ses textes d’usage, ses organisations vérifiées et la loi en vigueur s’il y en a une (statut `accord-coutumier` quand elle demande un accord).
- [x] Mêmes règles de contenu : sources du domaine public prouvé, aucun sens sans source, nom de la source, île seulement si la source la donne, jamais « tribal ». Exclus : tout reste humain (crânes surmodelés, reliquaires, os travaillés), et tout objet que la source dit secret ou interdit à la vue.
- [x] Le catalogue reste rapide (spec 022) : les puces d’aire défilent, la carte reste lisible au téléphone.

## Vérification

Test du corpus (champs, sources, usages, photos, zone de carte pour chaque aire). axe-core sans violation et sans débordement à 320, 390, 820 et 1440 px, clair et sombre ; capture de la carte et de fiches des nouvelles aires ; mesure du catalogue.

## Hors périmètre

Australie aborigène (hors Océanie insulaire), Indonésie (Papouasie occidentale comprise : ouvrages surtout néerlandais à vérifier séparément), Philippines et Taïwan.

## Notes de livraison

- 311 motifs de plus (683 → 994) et onze aires nouvelles : Papouasie-Nouvelle-Guinée 111, détroit de Torres 37, îles Salomon 39, Palaos 27, Carolines 11, îles Marshall 10, Kiribati 18, Niue 20, Tuvalu 14, Rotuma 5, Tokelau 1 ; Polynésie française 45 → 63. Sources et refus dans `outils/releves/README.md`.
- Sans motif, donc absentes de l’appli et de la carte : Wallis-et-Futuna (aucune source illustrée libre ; Burrows 1936 et 1937 encore protégés), Mariannes (atlas de Freycinet introuvable en ligne), Nauru (Hambruch 1914-1915, dessinatrices non nommées : à reprendre).
- Statut `accord-coutumier` : Papouasie-Nouvelle-Guinée (Copyright and Neighbouring Rights Act 2000, article 30, texte lu) et Niue (Tāoga Niue Act 2012, article 27). Lois et organisations vérifiées dans Repères.
- Écartés à la relecture : corps tatoués entiers (Sonsorol, Kiribati, Marshall), cartes de navigation *medo* (lecture secrète selon Krämer), tablettes et masques d’une maison des hommes (Haddon), étui à reliques de *tindalo* (Codrington), figures de parents défunts (Tokelau), gravures qui mêlent plusieurs objets, motifs de nattes (le tressage n’est pas une technique de l’appli).
- Chaîne de relevé : option `inverse` (planche imprimée en blanc sur noir). Carte : 760 × 460, étiquettes reliées par un trait, seulement les aires qui ont des motifs ; repliée au-dessus du catalogue (elle défile en largeur au téléphone).
- Mesure à 390 px, processeur ralenti quatre fois, médiane de cinq essais : plus grand élément affiché 1,6 s (1,4 s avec 683 motifs), page chargée 1,8 s ; paquet JS 5,4 Mo, 1,8 Mo compressé.
- Vérifié : 1 098 tests, axe-core sans violation et sans débordement sur 52 écrans (dont 25 des aires nouvelles, Essences et Repères) à 320, 390, 820 et 1440 px, clair et sombre. Pas essayé sur un vrai téléphone.
