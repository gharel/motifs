# AGENTS.md : Motifs (motifs du Pacifique pour la sculpture sur bois)

Consignes pour les agents de code (Claude Code, Codex, Copilot…) et pour les humains qui travaillent sur ce dépôt. Le produit est décrit dans `docs/PLAN.md`, l’analyse des outils et des sources dans `docs/BENCHMARK.md`, les décisions dans `docs/adr/`, les fonctionnalités dans `docs/specs/`.

Les demandes explicites de l’utilisateur priment sur ce document.

## État du projet

Cadrage du 4 décembre 2026 : nom **Motifs**, dépôt **public** `gharel/motifs` (code sous MIT), tous les motifs exportables avec avertissement (ADR 0003). Plan, specs et maquette (`maquette/index.html`) validés le même jour, avec les sept propositions 012 à 018, la couleur **bois de fer** et la licence **CC BY 4.0** des tracés.

Version 1 livrée le 5 décembre 2026 sur gharel.github.io/motifs : specs 001 à 018 codées, puis 019 (filtre par technique), 020 (sculptures photographiées, `public/photos/`), 021 (sept aires nouvelles, carte), 022 (catalogue par lots, tracés relatifs), 023 (Océanie élargie), 024 (essences en images) et 025 (rendu moins austère : frise de motifs, aires en liste par région, tracés en noir, badges de la fiche vers le catalogue filtré) le même jour, puis 026 (8 décembre : ouvrages d’avant 1916 retenus sans enquête sur les illustrateurs, plus de 110 ans ; 141 motifs de plus en Nouvelle-Calédonie, aux Marquises et en Polynésie française). Corpus au 13 décembre 2026 : 1 185 motifs dans vingt-trois aires (ADR 0006) : Marquises 345, Polynésie française 85, Nouvelle-Calédonie 210 (dont, le 13 décembre, 15 pétroglyphes d’Archambault 1908 et 26 bambous gravés de Hamy 1883 et Rivière 1888), Vanuatu 34, Papouasie-Nouvelle-Guinée 111 (Haddon 1894, Stephan 1907, Parkinson 1907 ; statut `accord-coutumier`, loi de 2000), détroit de Torres 37, îles Salomon 39, Nouvelle-Zélande 35, Fidji 33, Tonga 21, Samoa 39 (`accord-coutumier`, loi de 1998), Niue 20 (`accord-coutumier`, loi Tāoga Niue de 2012), Tuvalu 14, Tokelau 1, Rotuma 5, îles Cook 15, Hawaï 38, Rapa Nui 28, Palaos 27, Carolines 11, îles Marshall 10, Kiribati 18, Nauru 9 (Hambruch 1915 ; `accord-coutumier`, loi de 2026). Rien pour Wallis-et-Futuna et les Mariannes (aucune source illustrée libre). Le 15 décembre 2026 (spec 033), les 476 relevés en silhouette pleine sont retirés (corpus public : 709 motifs ; plus aucun motif public aux îles Cook, en Nouvelle-Zélande, à Tokelau et aux Tuvalu) et les tracés pixellisés sont lissés (`src/coeur/lissage.ts`, appelé par `rejouer.py`). Écartés par principe : moko maori, restes humains et ce qui en contient, rongorongo, objets dits secrets ou réservés à une maison des hommes, corps tatoués entiers. Sources retenues et écartées dans `outils/releves/README.md` (option `inverse` pour une planche en blanc sur noir). Carte des aires générée par `outils/carte/carte.py` (Natural Earth 1:10 m, seulement les aires qui ont des motifs) dans `src/vues/carte-aires.ts`, repliée au-dessus du catalogue. Essences : jusqu’à quatre photos libres par essence (arbre, feuille, écorce, bois ; Wikimedia Commons, CC BY, CC BY-SA ou domaine public), 33 essences et 93 images dans `public/essences/`. Aucun motif n’a encore d’ordre de tracé documenté (017 attend les dessins sur le sable du Vanuatu). Vérifié : 1 150 tests Vitest, axe-core sans violation et sans débordement à 320, 390, 820 et 1440 px, clair et sombre. Catalogue, planches et boîte « Ajouter un motif » affichés par lots de 24 (spec 022) ; paquet de 5,4 Mo (1,8 Mo compressé). Pas encore essayé sur un vrai téléphone ni imprimé.

Contenu privé (spec 027, ADR 0007, 11 décembre 2026) : les 887 motifs du dictionnaire de Huukena (*Hamani ha’a tuhuka te patutiki*, t. 1 et 2, ouvrage protégé ; 899 relevés, moins 11 étiquettes de texte et une flèche de renvoi retirées le 16 décembre) sont dans `public/prive/patutiki.bin`, chiffrés ; Réglages, « Contenu privé », les ajoute à Mes motifs avec le mot de passe, que seul l’utilisateur détient. Le même fichier porte 74 pétroglyphes de Nouvelle-Calédonie redessinés de Sand et Monnin 2007 (préfixe `perso-petro-`) et 4 déroulés de bambous gravés de Lobsiger-Dellenbach 1951 (`perso-bambou-`), ouvrages protégés, 13 décembre. Depuis le 14 décembre, il porte aussi les relevés personnels de l’utilisateur, auparavant de simples sauvegardes : carnets de croquis (`perso-carnet-`, `perso-raymond-`, source « Carnets de croquis ») et relevés de ses photos (`perso-casse-`, `perso-tatou-`, `perso-photos2-` à `perso-photos6-`, source « Relevés de photos »), soit 479 motifs ; le 16 décembre s'y ajoutent 50 relevés de Lifou : 35 panneaux de pétroglyphes peints découpés en rectangles et 10 figures libres (`perso-petro-lifou-`, les 12 anciennes figures peintes de `perso-photos2-` y sont regroupées) et 5 sculptures (`perso-photos6-`) ; les 227 sculptures (casse-têtes et gabarits, dessins de Raymond, sculptures des lots photo) portent leur photo en couleur, détourée sans l’ombre portée (les dessins de Raymond sans leurs étiquettes de prix), dans `photo` (WebP en data URL, vue « Sculpture | Contour ») ; les tatouages d’artistes vivants y restent d’usage personnel. Jamais de version en clair dans le dépôt ; rechiffrer avec `outils/prive/chiffrer.ts`. Pour modifier le paquet sans redemander le mot de passe : déposer un traitement dans `.prive-travaux/`, exécuté par la boucle `outils/prive/boucle.ps1` que l’utilisateur laisse ouverte dans un onglet (spec 027). Accès aussi par « Contenu privé » dans Mes motifs (`#/reglages/prive`). Listes plus courtes (spec 028) : variantes d’une même entrée regroupées en une carte (Te Patutiki : même case ; corpus : même aire et même nom), carrousel des variantes sur la fiche, mode édition dans Mes motifs, Mes motifs par lots de 24 avec filtres (recherche, source, lettre, sujet, aire, tri), vignettes compactes. Recherche de variantes par la forme (spec 029) : `outils/variantes/chercher.ts` propose les cinq entrées les plus proches d’un SVG ou d’une sauvegarde, l’utilisateur décide. Ajout depuis un fichier sans rien effacer (spec 030, Réglages, à côté de « Restaurer »). Éditeur vectoriel (spec 031, `#/editeur`) : créer un motif, retoucher un motif personnel, éditer une copie d’un motif du catalogue (jamais modifié) ; formes gardées dans `edition`, tracé revectorisé au format de l’appli. Atelier en étapes et pièce de tatouage (spec 032) : l’atelier se lit en étapes repliables (frise : Motifs, Bande, Pièce, Sortie ; tatouage : Zone du corps, Bandes et panneaux, Sortie) ; une pièce de tatouage se compose sur le déroulé d’un membre (tronc de cône mesuré au mètre ruban, `src/coeur/tatouage.ts`) ou d’une zone plane, en bandes qui tombent juste à la jointure et en panneaux, et sort en gabarit développé (`#/gabarit/tatouage`) ; enregistrée dans le magasin `frises` avec `type: "tatouage"`. Écran de lancement comme Hometastic (`#lancement` dans `index.html`, retiré par `main.ts`).

## Le produit

Application web installable, hors ligne, sans compte : des motifs du Pacifique (Polynésie, Mélanésie et Micronésie : vingt-trois aires) relevés dans des ouvrages anciens du domaine public, chacun avec sa fiche sourcée ; un atelier pour composer des frises et les enrouler sur une pièce ronde ou conique ; des gabarits à l’échelle en PDF découpé en feuilles ; un calque à l’écran ; une bibliothèque personnelle (photos vectorisées sur l’appareil) ; un carnet de pièces.

## Organisation

```
index.html                Coque : en-tête, navigation, écrans
src/main.ts               Thème, navigation par adresse, service worker, démarrage
src/fiches.ts             Copie identique du maître perso/socle/fiches.ts (allerEnHaut, suivreBalayage) : ne pas modifier ici
src/navigation.ts         Retour aux listes (position) et liste des fiches voisines (sessionStorage)
src/coeur/                Logique pure testée : recherche, frises, développés, tuilage, PDF, calibrage, nettoyage d’image
src/donnees/              Corpus : sources.json, un fichier par aire, usages.json (textes d’alerte)
src/stockage.ts           IndexedDB (base motifs), sauvegarde et restauration
src/vues/                 Un module par écran
src/styles/               socle-shadcn.css (copie du maître perso), styles de l’appli
outils/prive/             Chiffrement du contenu privé (spec 027) ; public/prive/ : fichiers chiffrés
outils/variantes/         Recherche de variantes par la forme (spec 029)
outils/releves/           Chaîne de relevé (Python et Node, hors application), un fichier par aire dans aires/
maquette/index.html       Maquette de référence
docs/                     PLAN.md, BENCHMARK.md, adr/, specs/, captures/
```

## Façon de travailler

1. **Lire avant d’écrire** : `docs/PLAN.md`, la spec concernée, les fichiers touchés.
2. **Une fonctionnalité = une spec** (`docs/specs/NNN-nom.md`, modèle dans `docs/specs/README.md`), validée, **puis les tests, puis le code**.
3. **Une décision structurante** = un ADR (`docs/adr/NNNN-titre.md`). Pas de nouveau paquet sans besoin concret.
4. **Petits changements ciblés**, un sujet par commit (Conventional Commits en français : `feat(atelier): …`).
5. **Ce fichier est la mémoire partagée** : le tenir à jour, court. `CLAUDE.md` ne fait que l’importer.
6. **Rendre compte honnêtement** : ce qui a été vérifié, ce qui ne l’a pas été.

## Règles du contenu (les plus importantes)

- **Aucun motif sans relevé source** (ouvrage, planche, figure, page, lien). Le tracé vient de la chaîne de relevé, jamais d’un dessin de mémoire ni d’une image trouvée en ligne.
- **Aucun sens inventé** : un sens ou une traduction s’affiche avec sa source et sa nature (`traduction`, `rapporte`) ; sinon « Sens non documenté ». Jamais les sens des sites de tatouage.
- **Cultures séparées** : une aire par motif ; jamais « tribal », jamais « polynésien » pour un motif marquisien ; l’atelier signale les mélanges.
- **Noms** : orthographe de la source, graphie actuelle à côté si une source la donne.
- **Statut d’usage** obligatoire (ADR 0003) ; un motif retiré à la demande d’une communauté ne revient pas.
- Ouvrages encore protégés (Ottino-Garanger, Huukena…) : cités, jamais reproduits en clair ; seule exception, le contenu privé chiffré de l’utilisateur (ADR 0007), qui n’entre jamais dans le corpus.
- Numérisations jamais versionnées (`outils/sources/scans/`).
- **Photos ajoutées à Mes motifs** (sculptures, tatouages, croquis) : avant de détourer, vérifier l’orientation (figures et visages tête en haut, objets longs debout, tête ou pointe en haut) et la perspective (photo prise de biais, page courbée : redresser en plan) ; corriger si besoin, et en cas de doute demander. Ces photos et leurs tracés restent hors du dépôt (sauvegarde `.motifs.json` à restaurer) ; ce qui est protégé n’entre que chiffré (ADR 0007).

## Règles de l’interface

- Socle commun des applis perso : `src/styles/socle-shadcn.css` est une copie du maître `perso/socle/socle-shadcn.css`, à ne pas modifier ici. Inter, contrôles 36 px (44 px au doigt), rayons 8, 14 et 12 px, jamais 999px, barre latérale dès 900 px, onglets en bas sur téléphone. L’appli ne pose que `--marque: oklch(0.5 0.06 55)` et `--marque-sombre: oklch(0.8 0.06 55)` (bois de fer, exception validée) et les couleurs de données des aires.
- Icône de l’appli : n° 5 « Quatre aires » (triangle, cercles, chevrons, losange), choisie le 5 décembre 2026 parmi les dix de `docs/identite/propositions.html` (`outils/identite/planche.py`). Même dessin dans `public/icones/`, la barre de `index.html` et la carte de la page perso.
- Thème commun : `skazy-outils:theme`, bouton `#bouton-theme` à trois états, `darkreader-lock`.
- Textes en français, typographie française (’, « », espaces insécables avant `: ; ! ? »` et entre nombre et unité : « 50 mm »). Pas d’emoji ; icônes Lucide au trait.
- Hiérarchie des actions : une action principale pleine, les autres en contour ; les outils secondaires (carnet, profondeurs, aperçu, calque) en boutons fantômes petits, toujours avec leur icône. Aires dans une liste groupée par région, l’aire choisie en puce qu’on retire. Sur téléphone, filtres sur une ligne qu’on fait glisser (`.defilant`) ; quatre choix exclusifs sur deux lignes de deux.
- Fiches : toute ouverture de fiche (même motif → motif) remet la page en haut (`allerEnHaut`, `main.ts`) ; les listes gardent leur position au retour. Balayage gauche/droite et flèches ← → passent à la fiche voisine de la liste d’où l’on vient (`location.replace`, pour que « Retour » ramène à la liste) ; une zone où le doigt sert déjà (planche zoomable) porte `data-sans-balayage`. Tri « N° croissant » dans le catalogue (`tri=num`) et Mes motifs.
- Vérifier à 320, 390, 820 et 1440 px, clair et sombre, axe-core sans violation, aucun débordement horizontal.

## Git et publication

- Versions : à chaque publication notable, augmenter la version de `package.json`, ajouter une entrée à `CHANGELOG.md` et poser l’étiquette `vX.Y.Z` (depuis la 0.2.0).
- Dépôt public `gharel/motifs`, branche `main`, GitHub Pages par Actions (actions épinglées par SHA).
- Ne pas committer `node_modules/`, `dist/`, numérisations, `.env`.
- Fins de ligne LF. Pas de `push --force` ni de réécriture d’historique sans demande explicite.
