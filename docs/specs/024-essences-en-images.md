# 024 : essences en images (arbre, feuille, écorce, bois)

- Statut : livrée le 5 décembre 2026 (demande de l’utilisateur du 5 décembre 2026 : « Pour les essences de bois : une vue de l’arbre, de la feuille, de l’écorce, et du bois est à ajouter »)
- Lot : 6

## Contexte

La page Essences décrit treize bois du Pacifique par le texte seulement. Pour reconnaître un arbre sur le terrain et choisir une bille, le sculpteur a besoin de voir l’arbre entier, la feuille, l’écorce et le bois (coupe, planche ou échantillon).

## Critères d’acceptation

- [x] Chaque fiche d’essence montre jusqu’à quatre vues, dans cet ordre : Arbre, Feuille, Écorce, Bois. Une vue sans image libre trouvée est dite (« Pas d’image libre trouvée »), jamais remplacée par une autre espèce.
- [x] Chaque image montre bien l’espèce de la fiche (nom latin dans la description ou la catégorie de la source) ; à défaut d’un échantillon de bois de l’espèce, rien.
- [x] Licences admises : domaine public, CC0, CC BY, CC BY-SA ; jamais NC ni ND. Chaque image porte son auteur, sa licence (avec lien) et un lien vers sa page d’origine, affichés sous l’image.
- [x] Images en WebP dans `public/essences/`, au plus 1 000 px de côté (redimensionnées, pas recadrées), gardées hors ligne comme le reste.
- [x] Toucher une image l’ouvre en grand (même fenêtre de zoom que les fiches de motifs ou nouvel onglet), avec un texte de remplacement « Arbre de *Intsia bijuga* », etc.
- [x] Mise en page : deux colonnes sur téléphone, quatre sur grand écran, sans débordement à 320 px.

## Vérification

Test des données : chaque image a sa vue (arbre, feuille, ecorce, bois), au plus une par vue, un fichier existant, une licence admise, un auteur et une page d’origine. axe-core sans violation et sans débordement à 320, 390, 820 et 1440 px, clair et sombre ; capture de la page Essences.

## Hors périmètre

Dessins botaniques anciens (possibles plus tard pour les vues manquantes) ; essences nouvelles des aires de la spec 023.

## Notes de livraison

- 39 images sur 52 vues, toutes de Wikimedia Commons (CC BY, CC BY-SA ou domaine public ; nom latin dans la description ou la catégorie du fichier), réduites à 1 000 px au plus en WebP, sans recadrage : 7,3 Mo dans `public/essences/`, gardés hors ligne. Bois : échantillons de la xylothèque du Cirad (numérisation Gallica, domaine public), grumes de kohu, bois de houp du Muséum de Toulouse.
- Vues manquantes : écorce de *Casuarina collina* ; feuille et écorce de *Montrouziera cauliflora* ; feuille, écorce et arbre de *Santalum austrocaledonicum* ; arbre, feuille et écorce de *Santalum insulare* des Marquises ; écorce et bois d’*Agathis macrophylla* ; arbre et écorce de *Cyclophyllum barbatum* (feuille : planche d’herbier du musée d’Auckland).
- Refusées à la relecture : l’arbre du santal calédonien (un faux-gaïac dans le même cadre), la feuille du santal des Marquises (planche d’une autre variété, des îles Cook), les échantillons qui mêlent plusieurs espèces, les photos à filigrane.
- `src/vues/essences.ts` : grille de quatre tuiles (deux colonnes au téléphone, quatre quand la fiche est large), crédit sous chaque image (auteur, licence avec lien, page d’origine), image ouverte en grand dans un nouvel onglet. Le filtre d’aire de la page ne garde que les aires où une essence est nommée.
- Vérifié : test des données (une image par vue au plus, fichier présent, licence admise, auteur, page d’origine), axe-core sans violation et sans débordement à 320, 390, 820 et 1440 px, clair et sombre.

Élargissement du 6 décembre 2026 (« trouve plus d’essences, 13 c’est peu ») : vingt essences nouvelles, 33 en tout, et 54 images de plus (93 en tout). Nouvelle-Zélande (tōtara, kauri, miro, mataī), Hawaï (‘ōhi‘a, koa, kauila, santal), Rapa Nui (toromiro), et des bois répandus dans tout le Pacifique : bancoulier, toi, pua, badamier, bourao, châtaignier de Tahiti, noni, santal yasi, pomme de Malaisie, arbre à pain des Mariannes, ébène des Salomon. Sources principales : profils Pacific Island Agroforestry, Te Ara, NZPCN, Scion, Rudall et Cartwright 2020 (figures hawaïennes, souvent identifiées au genre seulement : signalé en `reserve`). Écartées : *Artocarpus camansi* (usage non localisé, sans image), *Diospyros sandwicensis* (aucun usage de sculpture établi), et la photo de feuille de *Syzygium malaccense* (baies qui ne sont pas celles de l’espèce). Aucune essence pour le détroit de Torres ni pour les îles Marshall, Kiribati et Nauru (aucune source exploitable).
