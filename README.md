# Motifs

Bibliothèque de motifs du Pacifique pour la sculpture sur bois : Marquises, Polynésie, Nouvelle-Calédonie et Vanuatu. Chaque motif a sa fiche sourcée (nom d’origine, aire culturelle, sens documenté, relevé d’origine) ; l’appli compose des frises, les enroule sur une pièce ronde ou conique et sort des gabarits à l’échelle pour reporter sur le bois.

**Ouvrir l’appli : [gharel.github.io/motifs](https://gharel.github.io/motifs/)**. Elle s’installe (PWA), marche hors ligne et ne demande aucun compte : vos motifs, frises et pièces restent sur l’appareil.

## Ce qu’elle fait

- **Catalogue** filtrable par technique (tatouage, sculpture, gravure et relief, pétroglyphe, peinture), sujet, île, matière et aire, avec une carte des aires.
- **Sculptures photographiées** : la photographie de l’ouvrage, détourée, et son contour pour le gabarit.
- **Fiche** de chaque motif : nom selon la source, traduction seulement si la source la donne (sinon « Sens non documenté »), planche et figure d’origine avec lien vers la page numérisée, statut d’usage.
- **Atelier de frises** : jusqu’à six motifs, symétries, filets, négatif ; enroulement sur un cylindre, un cône ou un profil mesuré ; partage par lien (motifs du corpus seulement).
- **Gabarit à l’échelle** : PDF découpé en feuilles A4, A3 ou Lettre avec plan d’assemblage, recouvrement, repères de collage et règle de contrôle de 50 mm ; SVG à l’échelle et PNG 300 ppp.
- **Calque à l’écran** calibré avec une carte bancaire, écran maintenu allumé, verrou contre les touches involontaires.
- **Niveaux de profondeur** peints sur un motif ou une frise, hachurés dans le gabarit.
- **Aperçu sur la pièce** : le motif posé sur la photo de votre pièce, en perspective ou enroulé.
- **Mes motifs** : une photo de relevé (ou un SVG) cadrée, nettoyée et vectorisée sur l’appareil.
- **Carnet de pièces** : essence, mesures, étapes, photos d’avancement, journal des heures.
- **Essences du Pacifique**, **planches d’atelier** imprimables, **apprendre les noms** (boîtes de Leitner).
- Sauvegarde et restauration de toutes vos données dans un fichier.

## Corpus et sources

Version actuelle : **374 motifs**, tous relevés dans des ouvrages du domaine public.

- **Marquises (237)** : Willowdean Chatterson Handy, *Tattooing in the Marquesas* (Bishop Museum, 1922) ; Karl von den Steinen, *Die Marquesaner und ihre Kunst* (1925 et 1928) ; Ralph Linton, *The Material Culture of the Marquesas Islands* (1923) ; E. S. Craighill Handy, *The Native Culture in the Marquesas* (1923).
- **Polynésie (35)** : Hjalmar Stolpe, *Entwickelungserscheinungen in der Ornamentik der Naturvölker* (1892) ; Robert T. Aitken, *Ethnology of Tubuai* (Bishop Museum, 1930) ; James Edge-Partington et Charles Heape, *An Album of the Weapons… of the Natives of the Pacific Islands* (1890) ; British Museum, *Handbook to the Ethnographical Collections* (1910) ; Sydney Parkinson, *A Journal of a Voyage to the South Seas* (1773) ; John Hawkesworth, *An Account of the Voyages…* (1773) ; Henry Ling Roth, *Tatu in the Society Islands* (1905).
- **Nouvelle-Calédonie (78)** : les 47 pétroglyphes de Marius Archambault, *Note sur l’épigraphie des monuments lithiques de la Nouvelle-Calédonie* (1909) ; le tatouage « frégate », les flèches faîtières de Kanala et les portes de Lifou de Fritz Sarasin, *La Nouvelle-Calédonie et les îles Loyalty* (1917) ; 22 flèches faîtières photographiées de son *Atlas* (1929).
- **Vanuatu (24)** : Robert Henry Codrington, *The Melanesians* (1891) ; A. Bernard Deacon, *Notes on some islands of the New Hebrides* (1929) ; British Museum, *Handbook to the Ethnographical Collections* (1910) ; W. H. R. Rivers, *The History of Melanesian Society* (1914) ; Edge-Partington et Heape (1890).

Quand une source ne nomme pas un motif, la fiche le dit et porte un titre descriptif ; la lecture de l’auteur (« croix de Malte », « barque »…) reste la sienne, jamais un sens. Les ouvrages encore protégés sont cités, jamais reproduits.

La chaîne de relevé est dans `outils/releves/` et se rejoue à l’identique : `python -I outils/releves/rejouer.py` (voir son README).

## Respecter les cultures

Un motif reste attaché à son aire : l’atelier signale les frises qui mélangent des aires, le mot « tribal » n’est jamais employé. Chaque motif porte un statut d’usage ; ceux qui demandent l’accord de leurs détenteurs coutumiers affichent un avertissement avant export. Une communauté peut demander le retrait d’un motif par une issue : il ne reviendra pas.

## Développer

```powershell
npm ci
```

```powershell
npm run dev
```

```powershell
npm test
```

```powershell
npm run build
```

Vite et TypeScript sans framework, socle shadcn commun aux applis perso, IndexedDB pour les données. Consignes de travail : [AGENTS.md](AGENTS.md) ; produit : `docs/PLAN.md` ; fonctionnalités : `docs/specs/`.

## Licences

- Code : MIT.
- Tracés vectoriels : CC BY 4.0 (citez « Motifs, gharel.github.io/motifs » et l’ouvrage d’origine, que le gabarit imprime en pied de page).
- Les motifs eux-mêmes appartiennent au patrimoine des peuples qui les ont créés.
