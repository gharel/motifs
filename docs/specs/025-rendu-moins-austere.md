# 025 : un rendu moins austère

- Statut : validée (demande de l’utilisateur du 5 décembre 2026 : « fais une passe UX UI pour améliorer le rendu et le rendre moins austère »)
- Lot : 6

## Contexte

Avec 994 motifs dans vingt-deux aires, l’écran d’accueil est un mur : quatre lignes de puces d’aire au bureau avant le premier motif, des cartes toutes en silhouettes noires, des écrans vides (carnet, atelier) réduits à une phrase. L’appli reste dans le socle commun (`socle-shadcn.css`, ni nouvelle police, ni nouveau fond, une seule marque) : la couleur et la vie viennent des données elles-mêmes, les motifs, les couleurs d’aire et les photos d’essences.

## Critères d’acceptation

- [x] **Bandeau de frise** en tête du catalogue : une frise de vrais motifs du corpus, un par aire, chacun dans la couleur de son aire, décorative (cachée aux lecteurs d’écran), sans débordement à 320 px.
- [x] **Aires** : les vingt-deux puces cèdent la place à une liste « Toutes les aires » groupée par région (Polynésie, Mélanésie, Micronésie) avec le nombre de motifs, à côté des autres filtres ; l’aire choisie s’affiche en puce colorée qu’on retire d’un geste. La carte des aires reste.
- [x] **Cartes du catalogue** : le tracé prend une teinte de la couleur de son aire (contraste AA garanti avec le papier), un liseré de la couleur de l’aire sous la vignette, une légère élévation au survol et au focus. Les photos de sculptures ne changent pas.
- [x] **Fiche** : même teinte d’aire pour le tracé à l’écran. Gabarits, PDF et calque restent en noir.
- [x] **Écrans vides** : le carnet vide montre une frise et une invitation claire ; le lien vers les essences devient une carte avec quatre photos d’essences ; l’atelier sans motif montre une frise en filigrane et un bouton « Choisir dans le catalogue ».
- [x] Clair et sombre, 320 à 1440 px, axe-core sans violation, aucune régression des tests ni de la vitesse du catalogue.

## Vérification

Captures avant et après (catalogue, fiche, carnet, atelier) à 390 et 1440 px, clair et sombre ; axe-core sur les écrans habituels ; tests Vitest ; mesure du catalogue avec le même script que la spec 022.

## Hors périmètre

Nouvelle police, fond ou couleur de marque (le socle commun ne change pas) ; illustrations dessinées à la main ; animations au-delà d’une transition courte.

## Notes de livraison

Livrée le 5 décembre 2026.

- Frise : `motifsDeFrise()` (src/corpus.ts) prend dans chaque aire un tracé ramassé (rapport largeur sur hauteur entre 0,6 et 1,7), dessin de longueur médiane, sans photo si possible ; `friseDeco()` (src/vues/frise-deco.ts) l’affiche en `aria-hidden`, fondue aux deux bouts. Reprise en filigrane dans le carnet vide (8 motifs) et l’atelier vide (7).
- Aires : `REGIONS` (src/corpus.ts) groupe les aires dans la liste ; un test vérifie que chaque aire est dans une seule région. Au bureau, la recherche prend toute la largeur et les listes suivent à la largeur de leur texte (une grille à colonnes égales tronquait « Papouasie-Nouvelle-Guinée »).
- Teinte des tracés : `color-mix(in oklab, couleur d’aire 55 %, encre)`, contraste vérifié par axe-core ; gabarits, PDF et calque inchangés (noir).
- Vérifié : 1 100 tests Vitest, `tsc` sans erreur, axe-core sans violation ni débordement sur 416 pages (320, 390, 820, 1440 px, clair et sombre). Catalogue : LCP de 0,9 à 1,1 s (1,6 s avant), 24 cartes au premier lot.
- Non fait : sur téléphone, l’atelier vide montre sa frise en filigrane sous le formulaire, hors du premier écran.


Retours du 6 décembre 2026 : la frise d’en-tête perd son fondu sur les côtés (les motifs qui ne tiennent pas passent à une ligne cachée au lieu d’être coupés) ; les tracés du catalogue et de la fiche reviennent en noir, les photos gardent leurs couleurs d’origine (la teinte d’aire est retirée, seul le liseré reste) ; chaque badge de la fiche (aire, île, technique, sujet, matière, langue du nom) mène au catalogue filtré sur ce critère, avec un filtre `langue` nouveau et sa puce qu’on retire.
