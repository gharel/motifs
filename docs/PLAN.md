# Plan : Motifs

Version du 4 décembre 2026, validée le même jour (avec les sept propositions du § 6, la couleur bois de fer et la licence CC BY 4.0 des tracés). Analyse des outils existants et des sources : `docs/BENCHMARK.md`.

## 1. Le produit en une phrase

Une application web installable, utilisable hors ligne, qui réunit des **motifs du Pacifique relevés dans des sources anciennes du domaine public** (Marquises, Polynésie française, Nouvelle-Calédonie, Vanuatu au départ ; Nouvelle-Zélande, Fidji, Tonga, Samoa, îles Cook, Hawaï et Rapa Nui depuis la spec 021 ; Papouasie-Nouvelle-Guinée, détroit de Torres, îles Salomon, Niue, Tuvalu, Tokelau, Rotuma, Palaos, Carolines, îles Marshall et Kiribati depuis la spec 023, Nauru ensuite), chacun avec sa fiche sourcée, et qui aide à les **porter sur le bois** : frises, enroulement sur une pièce ronde ou conique, gabarit à l’échelle imprimé en feuilles A4, calque sur tablette.

## 2. Pour qui

Un sculpteur sur bois en Nouvelle-Calédonie qui travaille l’art marquisien, polynésien, kanak et océanien : à l’atelier sur tablette ou téléphone (mains occupées, sciure), au bureau sur ordinateur pour préparer et imprimer.

## 3. Principes (non négociables)

1. **Aucun motif sans relevé source** : ouvrage, planche, figure, page, lien vers la numérisation. Le tracé est vectorisé depuis ce relevé, jamais dessiné de mémoire.
2. **Aucun sens inventé.** Un sens s’affiche avec sa source et sa nature : *traduction du nom* (ce que dit la source), *sens rapporté* (source secondaire nommée) ; sinon « sens non documenté ». Jamais les sens qui circulent sur les sites de tatouage.
3. **Cultures séparées** : chaque motif appartient à une seule aire (une par culture ou par archipel : vingt-trois aires de Polynésie, de Mélanésie et de Micronésie au 5 décembre 2026 ; ADR 0006) et, si la source le dit, à une île. L’atelier signale toute frise qui mélange plusieurs aires. Jamais le mot « tribal ».
4. **L’origine voyage avec le motif** : chaque gabarit imprimé porte en pied le nom du motif, son aire et sa source.
5. **Avertir sans bloquer** (décision du 4 décembre 2026) : tout est exportable ; un motif dont l’usage relève d’un accord coutumier affiche un avertissement avant l’export (ADR 0003).
6. **Vos données restent sur cet appareil** : aucun compte, aucun envoi, aucune mesure d’audience.

## 4. Écrans

Barre latérale dès 900 px, cinq onglets en bas sur téléphone. Réglages dans l’en-tête (icône).

| Onglet | Rôle |
|---|---|
| **Catalogue** | Grille de motifs, recherche, filtres (aire, île, type, support), carte des aires ; ouvre la fiche |
| **Atelier** | Composer une frise, l’enrouler sur la pièce, sortir le gabarit ou le calque |
| **Carnet** | Une fiche par sculpture : essence, dimensions, motifs et frises, photos, heures |
| **Mes motifs** | Importer une photo ou un SVG, le vectoriser, le ranger dans sa bibliothèque privée |
| **Repères** | Respect des cultures, statuts d’usage, sources, glossaire, organisations |
| Réglages (en-tête) | Calibrage de l’écran, unité (mm ou cm), thème, sauvegarde et restauration |

## 5. Fonctionnalités de la version 1 (validées le 4 décembre 2026)

| Spec | Fonctionnalité |
|---|---|
| 001 | Fondations : coque installable, hors ligne, thème, navigation, stockage local, sauvegarde et restauration |
| 002 | Catalogue : recherche sans accents, filtres combinables, carte schématique des aires, compteur |
| 003 | Fiche motif : tracé, noms, traduction ou sens sourcés, aire et île, supports, relevé source, objets de musée de référence, statut d’usage, motifs voisins de la même aire |
| 004 | Corpus initial et chaîne de relevé : scans des sources, découpe, nettoyage, vectorisation, vérification sur planche |
| 005 | Atelier de frises : motifs en séquence, répétition, symétries, espacement, filets de bordure, positif ou négatif |
| 006 | Enroulement : cylindre, cône tronqué, profil mesuré ; nombre de répétitions qui tombe juste ; développé à plat |
| 007 | Gabarit à l’échelle : PDF vectoriel en mosaïque A4 ou A3 avec recouvrement, repères de collage, règle de contrôle ; SVG et PNG |
| 008 | Calque à l’écran : calibrage avec une carte bancaire, échelle 1, écran maintenu allumé |
| 009 | Mes motifs : import photo ou SVG, recadrage, seuil, vectorisation sur l’appareil, fiche privée |
| 010 | Carnet de pièces : essence, dimensions, étape, motifs et frises liés, photos d’avancement, journal des heures |
| 011 | Repères : respect, statuts d’usage, lois, sources, glossaire, organisations à contacter |

## 6. Fonctionnalités ajoutées à la version 1 (validées le 4 décembre 2026)

| Spec | Proposition | Pourquoi |
|---|---|---|
| 012 | **Aperçu sur la pièce** : photographier la pièce, y poser la frise (quatre coins en perspective, ou enroulée sur un cylindre), régler l’opacité | Juger proportions et placement avant le premier coup de gouge |
| 013 | **Niveaux de profondeur** : marquer les zones à creuser sur un ou trois niveaux ; le gabarit les hachure | Préparer une taille d’épargne ou un bas-relief, pas seulement un tracé |
| 014 | **Essences du Pacifique** : fiches bois (noms local et latin, dureté, usages anciens attestés, sources), reliées au carnet | Choisir et noter le bois au même endroit |
| 015 | **Planches d’atelier** : imprimer une sélection de motifs sur une feuille A4 avec noms et sources | Une référence au mur, sans écran |
| 016 | **Apprendre les noms** : cartes à retourner par aire (tracé ↔ nom), répétition espacée | Retenir le vocabulaire des motifs |
| 017 | **Tracé animé** : ordre du tracé, en particulier pour les dessins sur le sable du Vanuatu, faits d’une seule ligne | Comprendre la construction d’un motif avant de le reproduire |
| 018 | **Partager une frise par lien** : réglages dans l’adresse, sans serveur | Envoyer une composition à un client ou un ami |

## 7. Contenu : le corpus de la version 1

Objectif, sous réserve des sources exploitables (principe 1) :

| Aire | Cible | Source principale | Relevés au 5 décembre 2026 |
|---|---|---|---|
| Marquises | 40 motifs au moins | Handy 1922 (planches III à XXXVIII, noms par planche, traductions p. 25) ; von den Steinen 1925-1928 | 269 (Handy 1922, von den Steinen 1925 et 1928, Linton 1923, Handy 1923, Edge-Partington 1890, British Museum 1910) |
| Polynésie française (Australes, Société…) | 10 au moins | Bishop Museum Bulletins 1922-1930, objets de musées en domaine public | 45 (Stolpe 1892, Aitken 1930, Edge-Partington 1890, British Museum 1910, Parkinson et Hawkesworth 1773, Ling Roth 1905) |
| Nouvelle-Calédonie | 10 au moins | Sarasin 1929, Leenhardt | 126 (Archambault 1909, Sarasin 1917, Sarasin 1929 : flèches faîtières, chambranles, masques ; British Museum 1910, Edge-Partington 1890) |
| Vanuatu | 6 au moins | Deacon 1934 | 34 (Codrington 1891, Deacon 1929, British Museum 1910, Rivers 1914, Edge-Partington 1890, Sarasin 1929) |
| Nouvelle-Zélande (spec 021) | selon les sources | British Museum 1910, Hamilton 1896 | 35 (British Museum 1910, Parkinson 1773, Hamilton 1896) |
| Fidji (spec 021) | selon les sources | Edge-Partington 1890 | 33 (Edge-Partington 1890, British Museum 1910, Brigham 1911) |
| Tonga (spec 021) | selon les sources | Edge-Partington 1890 | 21 (Edge-Partington 1890) |
| Samoa (spec 021) | selon les sources | Hiroa 1930 | 39 (Hiroa 1930, Edge-Partington 1890) |
| Îles Cook (spec 021) | selon les sources | Edge-Partington 1890 | 15 (Edge-Partington 1890, Williams 1837, British Museum 1910) |
| Hawaï (spec 021) | selon les sources | Brigham 1911 | 38 (Edge-Partington 1890, Brigham 1911, British Museum 1910) |
| Rapa Nui (spec 021) | selon les sources | Thomson 1891 | 28 (Thomson 1891, Edge-Partington 1890, British Museum 1910) |

Polynésie et Vanuatu dépassent la cible depuis l’élargissement du 5 décembre 2026 (sculptures entières : A’a, ti’i, tambours, massues, couteaux *igot*). Le même jour, la spec 021 ouvre sept aires nouvelles (683 motifs en tout) et écarte par principe le moko maori, tout reste humain et les signes rongorongo. Greiner 1923 (HathiTrust), Deacon 1934 (JSTOR) et Leenhardt 1930 ne sont toujours pas accessibles automatiquement ; aucune source libre ne montre de tambour de Tanna ; le détail des sources retenues et écartées est dans `outils/releves/README.md`.

Chaîne de relevé (`outils/releves/`, hors application) : télécharger la numérisation (jamais versionnée), rendre la page en niveaux de gris, découper la figure, binariser, retirer lettres et poussières, vectoriser (imagetracerjs, ADR 0004), produire une planche de contrôle (relevé à côté du tracé) vérifiée à l’œil avant d’entrer dans le corpus. Essai du 4 décembre 2026 : cinq motifs de la planche XX de Handy (pakiei, kaka’a, honu, po’i’i, vai me’ama), fidèles au relevé.

## 8. Données

- **Corpus** (`src/donnees/`) : `sources.json` (ouvrages : auteur, titre, année, statut juridique, lien) et un fichier par aire (`marquises.json`…) ; tracés en chemins SVG dans le même fichier (ADR 0002). Validé par un test : champs obligatoires, source existante, identifiants uniques.
- **Données de l’utilisateur** (IndexedDB, base `motifs`) : mes motifs, frises enregistrées, pièces du carnet, photos (compressées en WebP à 1600 px), réglages (calibrage, unité). Sauvegarde : un fichier `.motifs.json` versionné (`format: 1`), photos incluses ; un import invalide est refusé sans rien écraser.

## 9. Technique

Vite et TypeScript sans framework, comme Horizon (ADR 0001) ; PWA avec service worker produit à la construction ; Inter auto-hébergée ; socle shadcn des applis perso, copié sans modification. Logique pure dans `src/coeur/` (géométrie des frises, développés, tuilage, écriture PDF, recherche), testée avec Vitest. PDF écrit par un petit module maison, sans dépendance (ADR 0005). Tracés du corpus réécrits en commandes relatives à la construction, sans perte ; listes longues affichées par lots (spec 022). Vectorisation : imagetracerjs (domaine public, Unlicense). Publication sur GitHub Pages par Actions à chaque push sur `main`.

## 10. Lots

| Lot | Contenu | Livré quand |
|---|---|---|
| 1 | 001, 002, 003, 011, corpus Marquises (004) | Catalogue et fiches en ligne, hors ligne, sur téléphone et ordinateur |
| 2 | 005, 006 | Une frise enroulée sur un cylindre et un cône, développé juste |
| 3 | 007, 008 | Gabarit PDF imprimé à 100 % vérifié avec la règle de contrôle |
| 4 | 009, 010 | Un motif importé d’une photo et une pièce du carnet avec photos, sauvegarde et restauration |
| 5 | Corpus Polynésie, Nouvelle-Calédonie, Vanuatu (004) et propositions validées (012 à 018) | Selon les sources trouvées |
| 6 | 019 filtre par technique, 020 sculptures photographiées (demandes du 5 décembre 2026) | Filtre au catalogue, photographies détourées sur les fiches |
| 7 | **032 pièce de tatouage et Atelier en étapes : prochaine à développer** (demande du 14 décembre 2026) | Un déroulé d’avant-bras imprimé à 100 % qui s’enroule juste ; Atelier en quatre étapes sans perte de fonction |

## 11. Hors périmètre

Comptes, synchronisation entre appareils, vente de gabarits, génération de motifs par IA, motifs inventés ou « inspirés », autres régions (Māori, Samoa, Hawaï…) tant que la version 1 n’est pas livrée, traduction de l’interface.

## 11 bis. Idées retenues pour la version 2 (5 décembre 2026)

Gardées pour plus tard à la demande de l’utilisateur ; chacune passera par une spec validée avant le code.

- **Données à compléter**, le code est déjà là : les **objets de référence** de la fiche (objets de musée portant le motif, d’après Linton 1923 et Handy 1923, qui donnent les numéros d’inventaire du Bishop Museum) ; l’**ordre du tracé** (017) des dessins sur le sable du Vanuatu, d’après Deacon 1934 (il faut le PDF de l’utilisateur, JSTOR).
- **Remplissage de surfaces** : paver une zone libre en deux dimensions (pale de pagaie, corps de tiki), et plus seulement une frise.
- **Recherche par dessin** : retrouver un motif en le dessinant du doigt.
- **Surfaces à double courbure** (sphère, selle) : mise à plat approchée, avec la déformation affichée.
- **Traceur et découpe numérique** : sortie pilotée, au-delà du SVG en millimètres.
- **Projection sur la pièce** au vidéoprojecteur, avec le mode calque.
- **Synchronisation entre appareils** (aujourd’hui : sauvegarde et restauration à la main).
- **Proposer un motif personnel au corpus public**, relu avant d’entrer.
- **Corpus** : reprendre les figures de von den Steinen écartées avec les scans plus fins de la Bodleian ; chambranles et tiki polynésiens si une source libre se présente.

## 12. Décisions du 4 décembre 2026

1. **Couleur de marque : bois de fer**, `oklch(0.5 0.06 55)` en clair et `oklch(0.8 0.06 55)` en sombre : brun peu saturé, exception au nuancier des applis perso (comme le bleu nuit de Hometastic), choisie sur la planche `docs/captures/planche-4-couleurs.png`.
2. **Licence des tracés et des fiches : CC BY 4.0** pour notre travail de relevé et de rédaction ; les motifs eux-mêmes restent le patrimoine des peuples concernés. Code sous MIT.
3. **Les sept propositions (012 à 018) entrent dans la version 1**, au lot 5.
4. Design : socle shadcn des applis perso, clair et sombre, adapté du téléphone (320 px) au grand écran.
