# Chaîne de relevé

Outils hors application qui produisent le corpus de Motifs à partir de numérisations du domaine public (ADR 0002 et 0004, spec 004). Rien ici n’est embarqué dans l’appli : seuls les fichiers `src/donnees/<aire>.json` le sont.

Une aire = un fichier `aires/<aire>.json` (`marquises`, `polynesie`, `nouvelle-caledonie`, `vanuatu`) qui produit `src/donnees/<aire>.json` et ses planches de contrôle dans `controle/<aire>/`.

## Rejouer

Prérequis : Python 3.11 ou plus avec PyMuPDF, Pillow, NumPy et SciPy ; Node 20 ou plus.

```sh
npm ci --prefix outils/releves        # une fois : imagetracerjs et pngjs (fait automatiquement si absent)
python -I outils/releves/rejouer.py   # toutes les aires : src/donnees/<aire>.json et controle/<aire>/
python -I outils/releves/rejouer.py --aire vanuatu   # une seule aire
```

Options :

- `--aire A` : ne rejoue qu’une aire.
- `--planche XX` (avec `--aire`) : ne rejoue qu’une planche (ou une page, pour une figure dans le texte) ; le corpus n’est pas réécrit, seules les planches de contrôle le sont.
- `--controle DOSSIER` et `--hauteur N` : écrire les planches de contrôle ailleurs, avec des vignettes plus grandes (utile pour relire un cadre).

Le script est déterministe : relancé sur le même PDF, il redonne les mêmes tracés.

Pour préparer de nouveaux relevés, `reperer.py <pdf> <page>` propose des cadres numérotés autour des figures d’une page (le texte est écarté) : image annotée et JSON dans `outils/sources/scans/reperes/`. Ce n’est qu’une aide : chaque cadre se relit sur la planche de contrôle.

## Les numérisations

Les fichiers attendus dans `outils/sources/scans/` et leurs adresses sont notés dans la clé `sources` de chaque fichier d’aire ; `rejouer.py` télécharge ceux qui manquent. Les ouvrages eux-mêmes (auteur, titre, statut juridique) sont décrits dans `src/donnees/sources.json`.

### Marquises

Willowdean C. Handy, *Tattooing in the Marquesas*, Bernice P. Bishop Museum Bulletin 1, Honolulu, 1922 (domaine public).

- Fiche : https://archive.org/details/TattooingInTheMarquesas
- PDF : https://archive.org/download/TattooingInTheMarquesas/TattooingInTheMarquesas.pdf

Le PDF est attendu dans `outils/sources/scans/handy-1922.pdf`. Ce dossier est ignoré par git : les numérisations ne sont jamais versionnées. S’il manque, `rejouer.py` le télécharge depuis l’adresse notée dans `aires/marquises.json`. Les rendus de pages (`outils/sources/scans/pages/`) et les fichiers intermédiaires (`outils/sources/scans/travail/<aire>/png` et `svg`) y sont aussi rangés.

Repères dans ce PDF (pages numérotées à partir de 0) : table des traductions de noms (p. 25 imprimée) en page 30 ; « Explanation of plates » en pages 32 à 37 ; planches I à XVII en pages 38 à 54, XVIII et XIX en 57 et 58, puis planche N en page N + 49 (XX en 69, XXXVIII en 87). Les pages 55, 56 et 59 à 68 sont des doublons de planches.

### Polynésie (Société, Australes, Tuamotu, Gambier)

Dépouillement du 5 décembre 2026. Règle : un motif n’entre que si la source le place dans l’une de ces îles ; les figures sans île, ou que la source rattache aux îles Hervey (Cook), restent dehors.

- Hjalmar Stolpe, « Entwickelungserscheinungen in der Ornamentik der Naturvölker », *Mittheilungen der Anthropologischen Gesellschaft in Wien* 22, 1892 (volume complet `stolpe-1892-volume.pdf`, article en pages 142 à 195 du PDF ; page imprimée = page PDF − 123). Retenus : fig. 30, 53, 56, 57. Écartés : fig. 25 et 28 (Ra’ivavae, mais relevés par frottage, trop granuleux pour un tracé fidèle), fig. 21 et 22 (gravures ombrées d’objets entiers), fig. 24, 26, 27, 29, 31 à 47 et 54, 55 (île non donnée : Stolpe range ces objets « en forme de pagaie » parmi ceux des îles Hervey et Tubuai), fig. 16 à 20, 44, 48 à 52 (Mangaia, îles Cook).
- Robert T. Aitken, *Ethnology of Tubuai*, Bishop Museum Bulletin 70, 1930. Retenus : fig. 1 c et 2. Les planches sont des photographies.
- Examinés sans relevé possible : Edge-Partington et Heape, *An Album of the Weapons…*, 1890 (lithographies d’objets entiers, ombrées et petites) ; Read 1892 (gravures d’objets, la planche XIV d’ornements est de Mangaia) ; Hall 1921, Brigham 1911, Handy 1927 (photographies). Greiner 1923 (*Polynesian Decorative Designs*) n’est accessible que sur HathiTrust, qui refuse les accès automatiques : à reprendre à la main.

### Vanuatu

- Robert Henry Codrington, *The Melanesians*, 1891. Retenus : fig. 30 (deux décors incisés d’ornements d’oreille des îles Banks, déroulés) et 31 (décor d’une canne d’Aurora). Écartés : fig. 8 (dessin des chapeaux *lano* sur un fond hachuré qui ne se sépare pas du dessin), fig. 4 à 6, 9 et 18 (gravures ombrées).
- A. Bernard Deacon, « Notes on some islands of the New Hebrides », *JRAI* 59, 1929 (volume complet). Retenu : fig. 3, la peinture *et-sa*. Numérisation à basse définition (environ 1,4 pixel par point).
- Écartés : Humphreys, *The Southern New Hebrides*, 1926 (statut juridique non établi : dates de l’auteur introuvables) ; Edge-Partington 1890 (gravures d’objets trop petites).
- **Les dessins sur le sable** (Deacon, « Geometrical drawings from Malekula and other islands of the New Hebrides », *JRAI* 64, 1934, domaine public) n’ont pas de numérisation libre accessible : seul JSTOR les diffuse. Avec le PDF de l’article déposé dans `outils/sources/scans/`, ils peuvent entrer dans le corpus, avec leur ordre de tracé.

### Nouvelle-Calédonie

- Marius Archambault, « Note sur l’épigraphie des monuments lithiques de la Nouvelle-Calédonie », *Comptes rendus de l’Académie des inscriptions et belles-lettres* 53, 1909, p. 134-144 (auteur mort en 1920). Le PDF de Persée est derrière un captcha : `rejouer.py` assemble les images de pages que Persée sert librement (clé `images` de la source ; page PDF 0 = p. 134). Retenus : les 47 pétroglyphes des fig. I et II (p. 138 et 139). Ils n’ont pas de nom : titres descriptifs, et la lecture d’Archambault (« croix de Malte », « barque », « serpent »…) va dans le contexte, citée comme la sienne, jamais comme un sens. Le type suit le classement d’Archambault (armes et instruments en `objet`). Archambault (p. 135) attribuait ces gravures à un peuple antérieur aux Kanak ; cette hypothèse de 1909 n’est pas reprise, les fiches portent le statut d’usage `kanak`. Les fig. 9, 23 et 32 ne sont pas commentées dans le texte.
- Fritz Sarasin, *La Nouvelle-Calédonie et les îles Loyalty*, traduit par Jean Roux, 1917 (auteur mort en 1942, traducteur en 1939). Retenus : fig. 35, le tatouage « frégate » des femmes (nom donné en français seulement) ; fig. 98 a et b, deux flèches faîtières de la région de Kanala, entières, et leurs quatre éléments nommés sur le dessin et traduits p. 175-176 (Bennon, Sindja, Püëschembe, Menekio). Les étiquettes manuscrites sont masquées. Statut `accord-coutumier` pour les flèches : « certaines familles ne doivent arborer sur leurs cases que l’une ou l’autre forme de flèche » (p. 176). Les autres figures sont des photographies.
- Écartés : Sarasin, *Atlas* de 1929 (e-rara), Taf. 49, fig. 6 et 7 (tatouages de femmes dessinés sur le visage et le corps : le tatouage ne se sépare pas du dessin du corps) et fig. 8 (la frégate, même modèle que la fig. 35 de 1917, à plus basse définition) ; les autres planches sont des photographies. Lambert, *Mœurs et superstitions des Néo-Calédoniens*, 1900 (gravures de Marichal, dont les dates sont introuvables : statut non établi). Edge-Partington 1890, pl. 132-133 (gravures d’objets trop petites). Leenhardt, *Notes d’ethnologie néo-calédonienne*, 1930 (domaine public, auteur mort en 1954) : pas de numérisation accessible automatiquement, à reprendre à la main.

## Étapes

1. `preparer.py` : rendu de la page en niveaux de gris au zoom demandé (PyMuPDF), découpe du cadre, masques blancs, rotation, binarisation (noir sous le seuil), retrait des composantes connexes de moins de `tailleMini` pixels (lettres de renvoi, poussières, bouts de motifs voisins), recadrage avec 4 px de marge.
2. `vectoriser.mjs` : imagetracerjs 1.2.6 (domaine public), deux couleurs, couche noire seule, trous rattachés à leur forme, un seul chemin en pair-impair, coordonnées entières.
3. `rejouer.py` : assemble les fiches et les tracés dans `src/donnees/<aire>.json` et dessine les planches de contrôle.
4. `controle.py` : une planche par planche de l’ouvrage (`controle/<aire>/<source>-NN.png`), découpe à gauche, tracé à droite (re-rastérisé depuis le chemin final). Dans la découpe, ce que le nettoyage a retiré est en rouge : on doit n’y voir que des lettres et des voisins, jamais une partie du motif.

## `aires/<aire>.json`

- `aire` : identifiant de l’aire ; `prefixe` : début obligatoire des identifiants (`mq-`, `po-`, `nc-`, `va-`).
- `sources` : pour chaque ouvrage, le nom du fichier PDF et son adresse de téléchargement (`telechargement`), ou, quand le PDF n’est pas libre, les images de pages à assembler (`images` : modèle d’adresse avec `{page}`, première et dernière page imprimée, résolution en ppp).
- `communs` : champs identiques pour tous les motifs de l’aire (langue, aire, supports, objets, statut d’usage, licence du tracé).
- `releves` : un objet par motif.
  - `id` : préfixe de l’aire, ouvrage, puis planche et figure (`mq-handy-<planche en chiffres>-<groupe en minuscule, ou x>-<lettre ou numéro>`).
  - `pagePdf` (à partir de 0), `zoom` (4 par défaut, 8 ou 10 pour les petits détails).
  - `cadre` : `[x0, y0, x1, y1]` en pixels du rendu à ce zoom, sur la page telle qu’imprimée.
  - `rotation` : en degrés, sens horaire (90 pour les planches imprimées à l’italienne).
  - `masques` : rectangles `[x0, y0, x1, y1]` blanchis, en pixels de la découpe avant rotation.
  - `seuil` (140 par défaut, plus haut pour les traits fins et gris), `tailleMini` (350 par défaut, plus bas quand le motif a de petits éléments, en pixels au zoom du relevé).
  - `fiche` : nom tel que la source l’écrit (apostrophe typographique), autres noms, île (seulement si la source la donne), type, `dires` (traduction ou sens, seulement quand la source les donne), `releve` (planche, figure, page imprimée, contexte : traduction de la légende). Quand la source ne nomme pas le motif : `sansNom: true` et un titre descriptif court en français dans `nom` (jamais un nom inventé dans une langue du Pacifique).

## Ajouter un motif

1. Repérer l’élément et sa lettre dans l’« Explanation of plates » ; l’écarter en cas de doute sur la lettre.
2. Ajouter l’objet dans `aires/<aire>.json`, rejouer la planche avec `--aire` et `--planche`, regarder la planche de contrôle (grande taille au besoin).
3. Corriger cadre, masques, seuil ou taille mini tant que le tracé n’est pas fidèle : aucune lettre ni morceau de voisin, rien du motif qui manque.
4. Rejouer le tout.
