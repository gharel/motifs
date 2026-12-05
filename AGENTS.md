# AGENTS.md : Motifs (motifs du Pacifique pour la sculpture sur bois)

Consignes pour les agents de code (Claude Code, Codex, Copilot…) et pour les humains qui travaillent sur ce dépôt. Le produit est décrit dans `docs/PLAN.md`, l’analyse des outils et des sources dans `docs/BENCHMARK.md`, les décisions dans `docs/adr/`, les fonctionnalités dans `docs/specs/`.

Les demandes explicites de l’utilisateur priment sur ce document.

## État du projet

Cadrage du 4 décembre 2026 : nom **Motifs**, dépôt **public** `gharel/motifs` (code sous MIT), tous les motifs exportables avec avertissement (ADR 0003). Plan, specs et maquette (`maquette/index.html`) validés le même jour, avec les sept propositions 012 à 018, la couleur **bois de fer** et la licence **CC BY 4.0** des tracés.

Version 1 livrée le 5 décembre 2026 sur gharel.github.io/motifs : specs 001 à 018 codées, puis 019 (filtre par technique) et 020 (sculptures photographiées, `public/photos/`) le même jour. Corpus au 5 décembre 2026 : 683 motifs dans onze aires (spec 021, ADR 0006) : Marquises 269 (Handy 1922 et 1923, von den Steinen 1925 et 1928, Linton 1923 : patutiki nommés, décors et tiki sculptés), Polynésie française 45 (A’a de Rurutu, ti’i, tambour de Ra’ivavae, pilons), Nouvelle-Calédonie 126 (pétroglyphes d’Archambault 1909, Sarasin 1917, 64 sculptures photographiées de l’*Atlas* Sarasin 1929 : flèches faîtières, chambranles, masques), Vanuatu 34 (tambours d’Ambrym et de Malekula, massues de Tanna, couteaux *igot* ; aucun tambour de Tanna dans une source libre), Nouvelle-Zélande 35 (British Museum 1910, Hamilton 1896, Parkinson 1773), Fidji 33, Tonga 21, Samoa 39 (Hiroa 1930 : tatouages nommés, statut `accord-coutumier`, loi de 1998), îles Cook 15, Hawaï 38 (Brigham 1911), Rapa Nui 28 (Thomson 1891). Écartés par principe : moko maori, restes humains, rongorongo. Sources retenues et écartées dans `outils/releves/README.md`. Carte des aires générée par `outils/carte/carte.py` (Natural Earth 1:10 m) dans `src/vues/carte-aires.ts`. Aucun motif n’a encore d’ordre de tracé documenté (017 attend les dessins sur le sable du Vanuatu). Sculptures connues par une photographie, une gravure ou un dessin : image de la source détourée (`image` dit la nature quand ce n’est pas une photographie). Vérifié : 767 tests Vitest, axe-core sans violation et sans débordement sur 38 écrans (dont 11 des aires nouvelles) à 320, 390, 820 et 1440 px, clair et sombre. Catalogue, planches et boîte « Ajouter un motif » affichés par lots de 24 (spec 022) ; tracés réécrits en commandes relatives à la construction (`vite.config.ts`, sans perte) : paquet de 3,4 Mo. Pas encore essayé sur un vrai téléphone ni imprimé.

## Le produit

Application web installable, hors ligne, sans compte : des motifs du Pacifique (Marquises, Polynésie française, Nouvelle-Calédonie, Vanuatu, Nouvelle-Zélande, Fidji, Tonga, Samoa, îles Cook, Hawaï, Rapa Nui) relevés dans des ouvrages anciens du domaine public, chacun avec sa fiche sourcée ; un atelier pour composer des frises et les enrouler sur une pièce ronde ou conique ; des gabarits à l’échelle en PDF découpé en feuilles ; un calque à l’écran ; une bibliothèque personnelle (photos vectorisées sur l’appareil) ; un carnet de pièces.

## Organisation

```
index.html                Coque : en-tête, navigation, écrans
src/main.ts               Thème, navigation par adresse, service worker, démarrage
src/coeur/                Logique pure testée : recherche, frises, développés, tuilage, PDF, calibrage, nettoyage d’image
src/donnees/              Corpus : sources.json, un fichier par aire, usages.json (textes d’alerte)
src/stockage.ts           IndexedDB (base motifs), sauvegarde et restauration
src/vues/                 Un module par écran
src/styles/               socle-shadcn.css (copie du maître perso), styles de l’appli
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
- Ouvrages encore protégés (Ottino-Garanger, Huukena…) : cités, jamais reproduits.
- Numérisations jamais versionnées (`outils/sources/scans/`).

## Règles de l’interface

- Socle commun des applis perso : `src/styles/socle-shadcn.css` est une copie du maître `perso/socle/socle-shadcn.css`, à ne pas modifier ici. Inter, contrôles 36 px (44 px au doigt), rayons 8, 14 et 12 px, jamais 999px, barre latérale dès 900 px, onglets en bas sur téléphone. L’appli ne pose que `--marque: oklch(0.5 0.06 55)` et `--marque-sombre: oklch(0.8 0.06 55)` (bois de fer, exception validée) et les couleurs de données des aires.
- Icône de l’appli : n° 5 « Quatre aires » (triangle, cercles, chevrons, losange), choisie le 5 décembre 2026 parmi les dix de `docs/identite/propositions.html` (`outils/identite/planche.py`). Même dessin dans `public/icones/`, la barre de `index.html` et la carte de la page perso.
- Thème commun : `skazy-outils:theme`, bouton `#bouton-theme` à trois états, `darkreader-lock`.
- Textes en français, typographie française (’, « », espaces insécables avant `: ; ! ? »` et entre nombre et unité : « 50 mm »). Pas d’emoji ; icônes Lucide au trait.
- Hiérarchie des actions : une action principale pleine, les autres en contour ; les outils secondaires (carnet, profondeurs, aperçu, calque) en boutons fantômes petits, toujours avec leur icône. Sur téléphone, filtres et puces d’aire sur une ligne qu’on fait glisser (`.defilant`) ; quatre choix exclusifs sur deux lignes de deux.
- Vérifier à 320, 390, 820 et 1440 px, clair et sombre, axe-core sans violation, aucun débordement horizontal.

## Git et publication

- Dépôt public `gharel/motifs`, branche `main`, GitHub Pages par Actions (actions épinglées par SHA).
- Ne pas committer `node_modules/`, `dist/`, numérisations, `.env`.
- Fins de ligne LF. Pas de `push --force` ni de réécriture d’historique sans demande explicite.
