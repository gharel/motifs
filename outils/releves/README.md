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

Relevés de Handy 1922 : 130 éléments nommés et isolables des planches III à XXX et XXXVIII, chacun repéré par sa lettre dans l’« Explanation of plates ». Pour un motif répété à gauche et à droite (« left and right »), un seul exemplaire est relevé, celui de gauche (`figure` : « A, a (gauche) ») ; un motif du centre est relevé à part (suffixe `-2`). Écartés : les éléments pris dans le dessin d’un visage, d’une main ou d’une jambe (planches III à V, VII à X, XIII C, XVI a, e, f, g, XXIX a, d), les grandes plages noires d’un seul tenant (XXVI A a à d, B a à d ; XXXVIII B), les lettres ambiguës (XV b, XXVI A g centre, XXIX f, XXX j) et les figures sans nom ; XXXIII à XXXVII (jambes composites) et XXII (planche grise) ne sont pas relevées.

Autres ouvrages (sources `vondensteinen-1925`, `linton-1923`, `handy-1923`, `vondensteinen-1928`, déclarées dans `aires/marquises.json`) :

- Karl von den Steinen, *Die Marquesaner und ihre Kunst*, I *Tatauierung*, 1925 (scan de la Kolonialbibliothek de Francfort ; page imprimée = page PDF − 13). Motifs de tatouage nommés par les tuhuna, traduits de l’allemand avec le nom marquisien et la page ; la traduction de Handy 1922 (p. 25) est ajoutée quand le nom concorde. Retenus (51) : Abb. 81, n° 7, 9, 11 à 13 (chevrons et dents de requin) ; Abb. 99 a ; Abb. 100 (planche des étua : A, K à N, P, Q, a, m, o à t) ; Abb. 101 à 103 (frises) ; Abb. 110, n° 2 et 3 ; 111, rangée II, n° 5 ; 112 a à c, e ; 114 c ; 115 b et c ; 118a ; 119 a, e à g (*kea*, tortue) ; 125, n° 1 à 7, 9 et 10 (*matahoata*, *vau*) ; 126 I à III. Écartés (tracé bruité, flou ou incomplet) : Abb. 81, n° 14 ; 99 b ; 100 O ; 110, n° 1 et 4 ; 111, rangée II, n° 2 ; 112 d et f ; 114 a et b ; 115 a ; 119 d. Une numérisation plus fine existe aussi pour ce tome à la Bodleian (http://dbooks.bodleian.ox.ac.uk/books/PDFs/N10416422.pdf, 105 Mo).

- Ralph Linton, *The Material Culture of the Marquesas Islands*, Bishop Museum Memoirs VIII, 5, 1923 (planche N = page PDF N + 177). Retenus : pl. LXII (décors de récipients en bois : bandes B, J à M, O et remplissage P), LXIII (éléments de motifs : la série du *pokaa* A 15 à 20, *eipuoto* A 21 à 24 et 27, B 1 à 3), LXIV (figures humaines et animales sculptées : A 1 à 3, B 1 à 4), fig. 4 et 6 (décors de poteaux de maison). Les motifs sans nom de Linton gardent un titre descriptif. Écartés : pl. LXII A, C à H, N, Q (hachures simples ou grises), LXIII 1 à 14, 25, 26, 28 à 34 (sans nom ou rattachement incertain), fig. 4 a à e, h et 6 c, e (hachures denses, frottages).
- E. S. C. Handy, *The Native Culture in the Marquesas*, Bishop Museum Bulletin 9, 1923. Retenus : fig. 12 a (pommeau de massue *u’u* à deux visages), 22 b (*tava*), 22 d (tiki miniature en pierre, figure simple), 23 d (*taiana*, ornement d’oreille en os). Écartés : fig. 22 a (tiki de bois, croquis ombré), 22 d double, 26 b et c (gravures ombrées).
- Karl von den Steinen, *Die Marquesaner und ihre Kunst*, II *Plastik*, 1928 (scan de la Kolonialbibliothek de Francfort, environ 1,3 pixel par point ; page imprimée = page PDF − 11). Retenus : Abb. 179, n° 6 et 7 (ornements de joue « tapu ») et Abb. 210 a et g. Écartés pour la définition du scan (tracés en marches d’escalier, pointillés devenus poussière) : Abb. 179, n° 5 et 10, Abb. 200, 204, 210 b à f, 211 b ; les photographies. Une numérisation plus fine existe à la Bodleian (http://dbooks.bodleian.ox.ac.uk/books/PDFs/N10416421.pdf, 152 Mo) : à essayer avant de reprendre ces figures.
- Tiki de pierre et de bois photographiés (von den Steinen II et III, Linton pl. LIV, LV, LXXXIV) : pas de relevé, une photographie de ronde-bosse ne donne pas de tracé fidèle.

### Polynésie (Société, Australes, Tuamotu, Gambier)

Dépouillement du 5 décembre 2026. Règle : un motif n’entre que si la source le place dans l’une de ces îles ; les figures sans île, ou que la source rattache aux îles Hervey (Cook), restent dehors.

- Hjalmar Stolpe, « Entwickelungserscheinungen in der Ornamentik der Naturvölker », *Mittheilungen der Anthropologischen Gesellschaft in Wien* 22, 1892 (volume complet `stolpe-1892-volume.pdf`, article en pages 142 à 195 du PDF ; page imprimée = page PDF − 123). Retenus : fig. 30, 53, 56, 57. Écartés : fig. 25 et 28 (Ra’ivavae, mais relevés par frottage, trop granuleux pour un tracé fidèle), fig. 21 et 22 (gravures ombrées d’objets entiers), fig. 24, 26, 27, 29, 31 à 47 et 54, 55 (île non donnée : Stolpe range ces objets « en forme de pagaie » parmi ceux des îles Hervey et Tubuai), fig. 16 à 20, 44, 48 à 52 (Mangaia, îles Cook).
- Robert T. Aitken, *Ethnology of Tubuai*, Bishop Museum Bulletin 70, 1930. Retenus : fig. 1 c et 2. Les planches sont des photographies.
- James Edge-Partington et Charles Heape, *An Album of the Weapons, Tools, Ornaments, Articles of Dress etc. of the Natives of the Pacific Islands*, première série, Manchester, 1890 (archive.org, `albumofweaponsto04edge`). Statut : planches « drawn and described » par Edge-Partington (1854-1930) ; Heape, coéditeur, est mort en 1926 selon le Manchester Museum, qui conserve sa collection (blog Ancient Worlds, 4 août 2014 ; aucune autre source trouvée). Dessins à la plume, légendes manuscrites ; planche N = page PDF 28 + 2N à partir de la pl. 15 (26 + 2N avant ; 2N + 32 pour les Nouvelles-Hébrides). L’index des lieux (PDF 10) renvoie « RAIVAVAI » à « HIGH I. ». Retenus : pl. 11, n° 3 et pl. 12, n° 4 (Ra’ivavae), pl. 16, n° 2 (tambour, Ra’ivavae), pl. 20, n° 2 (A’a de Rurutu, face et profil), pl. 21, n° 2 (idole de corail), pl. 24, n° 5 à 9 (ti’i et ornement de pirogue, Tahiti), pl. 26, n° 1 (*fare-na-atua*) et 2 (*Tahiri Anunaehau*), pl. 32, n° 1, 3, 4, 7 (« Tahitian Group », sans île). Écartés : objets donnés pour Rarotonga, Mangaia, les îles Hervey ou Aitutaki, pièces lisses, dieux de vannerie.
- British Museum, *Handbook to the Ethnographical Collections*, 1910 (voir Vanuatu). Retenus : pl. VIII (A’a de Rurutu, « Tangaroa Upao Vahu », photographies de face et de dos), fig. 129, n° 4 à 6 (pilons de Tahiti), fig. 141 (sanctuaire d’une déesse). Écarté : fig. 139 (« Oro », bois gainé de tresse, sans sculpture).
- Sydney Parkinson, *A Journal of a Voyage to the South Seas*, 1773, pl. XIII (dessinée par S. H. Grimm, gravée par W. Darling en 1773 ; explication p. 75-76) : n° 7 (*ebupa*), 10 et 11, sans île (« Otaheite, & of the adjacent Islands »).
- John Hawkesworth, *An Account of the Voyages…*, 1773, vol. 2, pl. 12 : les deux manches de chasse-mouches « made in Otaheite » (explication des planches, vol. 1, p. xxxvi). Écartée : la pièce du centre (« Island Ohiteroa », losanges hachurés).
- Henry Ling Roth, « Tatu in the Society Islands », *JAI* 35, 1905, pl. XXIII, fig. 1 : tatouage des fesses, Tahiti (dessins de l’expédition de Cook), nommé *towmarro* et *avaree* d’après J. R. Forster cité p. 284.
- Les gravures du XVIIIe siècle (Parkinson, Hawkesworth) sont retenues bien que leurs graveurs n’aient pas de date de mort sourcée : actifs en 1773, ils sont morts avant 1956.
- Examinés sans relevé possible : Read 1892 (gravures d’objets, la planche XIV d’ornements est de Mangaia) ; Hall 1921, Brigham 1911, Handy 1927 (photographies) ; Stokes 1910 (pétroglyphes en photographies inexploitables) ; Ratzel 1886 (illustrateurs non tous identifiés) ; Caillot 1909 (Gallica, accès automatique refusé). Greiner 1923 (*Polynesian Decorative Designs*) et W. C. Handy 1927 (*Handcrafts of the Society Islands*) ne sont accessibles que sur HathiTrust : à reprendre à la main.

### Vanuatu

- Robert Henry Codrington, *The Melanesians*, 1891. Retenus : fig. 30 (deux décors incisés d’ornements d’oreille des îles Banks, déroulés) et 31 (décor d’une canne d’Aurora). Écartés : fig. 8 (dessin des chapeaux *lano* sur un fond hachuré qui ne se sépare pas du dessin), fig. 4 à 6, 9 et 18 (gravures ombrées).
- A. Bernard Deacon, « Notes on some islands of the New Hebrides », *JRAI* 59, 1929 (volume complet). Retenu : fig. 3, la peinture *et-sa*. Numérisation à basse définition (environ 1,4 pixel par point).
- Codrington 1891, fig. 33 (p. 337, page PDF = imprimée + 21) : les deux tambours debout d’Ambrym, gravure d’après une photographie du capitaine Acland (1847-1924), en silhouette avec l’image de la gravure (`"image": "gravure"`). Codrington ne nomme pas le tambour d’Ambrym (« kore » et « singsing » sont d’autres îles).
- British Museum, *Handbook to the Ethnographical Collections*, 1910 (T. A. Joyce, O. M. Dalton, sous C. H. Read ; page PDF = imprimée + 31 vers la p. 130, + 33 aux p. 136-138). Retenus : fig. 116 (gong de Malekula, photographie), fig. 108, n° 1 (et sa tête vue de dessus), 2 et 3 (massues de Tanna et d’Erromango, gravure). Écartés : fig. 108, n° 4 (tête trop pâle, contour ouvert), fig. 118 (restes humains).
- W. H. R. Rivers, *The History of Melanesian Society*, vol. 1, 1914. Retenus : huit couteaux à pouding *igot* d’Ureparapara (pl. V, A 1, A 4, B 6, B 7 ; pl. VI, C 1, C 3, C 4 ; pl. VII, D 1), photographies sans photographe nommé, en silhouette avec la photo. Interdites : pl. III, IV et XIV (photographies de Palmer et Durrad, dates introuvables). Écartés : pl. V, B 9 et pl. VI, C 6 (autre île ou provenance inconnue), pl. VII, E 1 à 4 (copiés d’Edge-Partington), pl. X (masque *wis* : une frange de feuilles, sans silhouette utile).
- Edge-Partington et Heape, *Album*, 1890 (planche N = page PDF 2N + 32 pour les Nouvelles-Hébrides ; statut : voir Polynésie). Retenus : pl. 139, n° 1 (massue à visage, Pentecôte) et 8 (massue, Tanna), pl. 144, n° 1 (figure sculptée, Malekula), pl. 151, n° 3 (décor gravé d’un ornement d’oreille en bambou, îles Banks) et 9 (couteau à pouding, Mota). Écartés : pl. 139, n° 2 (croquis hachuré), pl. 140 (îles données « probably »), pl. 143 (traits cassés, masque de feuilles ; n° 4, crâne), pl. 144, n° 3 (os humain).
- Speiser, *Two Years with the Natives in the Western Pacific*, 1913 (auteur mort en 1949) : les tambours photographiés près de Port Sandwich (PDF 177) ne se détachent pas du feuillage ; aucun relevé.
- Tanna : aucune source libre ne montre de tambour sculpté ; Humphreys 1926, p. 66, écrit qu’il n’y a « no art beyond the crudest tracing of a design on the tapa belts ». Les massues du British Museum et d’Edge-Partington en tiennent lieu.
- Écartés : Humphreys, *The Southern New Hebrides*, 1926 (statut juridique non établi : dates de Clarence Blake Humphreys introuvables) ; Codrington, fig. 5 et 6 (losanges hachurés : le remplissage donne des bords déchiquetés) ; Cook, *A Voyage towards the South Pole*, 1777, pl. XVIII (objets de Malekula et de Tanna sans île par numéro) ; Lamb, *Saints and Savages*, 1905 (photographies de J. W. Mansfield, vivant en 1930) ; Schmeltz et Krause, *Museum Godeffroy*, 1881 (lithographe W. Gummelt sans dates) ; Speiser, *Ethnographische Materialien*, 1923, et Deacon, *Malekula*, 1934 (pas de numérisation libre accessible).
- **Les dessins sur le sable** (Deacon, « Geometrical drawings from Malekula and other islands of the New Hebrides », *JRAI* 64, 1934, domaine public) n’ont pas de numérisation libre accessible : seul JSTOR les diffuse. Avec le PDF de l’article déposé dans `outils/sources/scans/`, ils peuvent entrer dans le corpus, avec leur ordre de tracé.

### Nouvelle-Calédonie

- Marius Archambault, « Note sur l’épigraphie des monuments lithiques de la Nouvelle-Calédonie », *Comptes rendus de l’Académie des inscriptions et belles-lettres* 53, 1909, p. 134-144 (auteur mort en 1920). Le PDF de Persée est derrière un captcha : `rejouer.py` assemble les images de pages que Persée sert librement (clé `images` de la source ; page PDF 0 = p. 134). Retenus : les 47 pétroglyphes des fig. I et II (p. 138 et 139). Ils n’ont pas de nom : titres descriptifs, et la lecture d’Archambault (« croix de Malte », « barque », « serpent »…) va dans le contexte, citée comme la sienne, jamais comme un sens. Le type suit le classement d’Archambault (armes et instruments en `objet`). Archambault (p. 135) attribuait ces gravures à un peuple antérieur aux Kanak ; cette hypothèse de 1909 n’est pas reprise, les fiches portent le statut d’usage `kanak`. Les fig. 9, 23 et 32 ne sont pas commentées dans le texte.
- Fritz Sarasin, *La Nouvelle-Calédonie et les îles Loyalty*, traduit par Jean Roux, 1917 (auteur mort en 1942, traducteur en 1939). Retenus : fig. 35, le tatouage « frégate » des femmes (nom donné en français seulement) ; fig. 98 a et b, deux flèches faîtières de la région de Kanala, entières, et leurs quatre éléments nommés sur le dessin et traduits p. 175-176 (Bennon, Sindja, Püëschembe, Menekio). Les étiquettes manuscrites sont masquées. Statut `accord-coutumier` pour les flèches : « certaines familles ne doivent arborer sur leurs cases que l’une ou l’autre forme de flèche » (p. 176). Fig. 172 : les deux panneaux de bois gravés de losanges qui flanquent la porte d’une case de Nathalo (Lifou), d’après une esquisse de Sarasin (p. 278), motif gravé seul. Les autres figures sont des photographies.
- Fritz Sarasin, *Ethnologie der Neu-Caledonier und Loyalty-Insulaner*, *Atlas*, 1929 (e-rara, Public Domain Mark). Les images de pages viennent du serveur IIIF d’e-rara en pleine définition (environ 2 700 × 3 600 pixels, clé `images`, page PDF 0 = Taf. 41, 4 = Taf. 42, 8 = Taf. 43), plus nettes que le PDF. Retenues : 22 flèches faîtières photographiées (Taf. 41, fig. 2 à 5, 7 à 9, 11 à 13 ; Taf. 42, fig. 1 à 6, 10, 11 ; Taf. 43, fig. 1 à 4), relevées en **silhouette** (option `silhouette`) : le contour seul, sans le détail sculpté, ce que dit le contexte de chaque fiche. Seulement des objets du musée de Bâle (rapportés par Sarasin et Roux) ou photographiés sur place par Sarasin ; les clichés des autres musées (Stuttgart, Paris, Bordeaux, Dresde, Toulouse, Nouméa) sont laissés de côté. Taf. 43, fig. 8 et 9 : les mêmes schémas que les fig. 98 a et b de 1917, déjà relevés ; fig. 5 à 7 : poteaux de cérémonie.
- Chambranles : aucun dessin au trait libre pour la Grande Terre. Ils ne sont connus ici que par des photographies (Sarasin 1917, fig. 17, 79, 97 ; *Atlas* 1929, Taf. 38 à 40) où le décor est un relief : un seuillage, même local, n’en tire que des bouts d’ombres, pas un tracé fidèle, et la silhouette d’une planche n’apprend rien. À relever à la main, ou d’après un dessin libre s’il s’en trouve.
- Écartés : Sarasin, *Atlas* de 1929, Taf. 49, fig. 6 et 7 (tatouages de femmes dessinés sur le visage et le corps : le tatouage ne se sépare pas du dessin du corps) et fig. 8 (la frégate, même modèle que la fig. 35 de 1917, à plus basse définition). Ratzel, *Völkerkunde*, t. 2, 1886, p. 268 (gravure ombrée de flèches et d’un chambranle superposés, graveur non identifié). Lambert, *Mœurs et superstitions des Néo-Calédoniens*, 1900 (gravures de Marichal, dont les dates sont introuvables : statut non établi). Edge-Partington 1890, pl. 132-133 (gravures d’objets trop petites). Leenhardt, *Notes d’ethnologie néo-calédonienne*, 1930 (domaine public, auteur mort en 1954) : pas de numérisation accessible automatiquement, à reprendre à la main.

## Étapes

1. `preparer.py` : rendu de la page en niveaux de gris au zoom demandé (PyMuPDF), découpe du cadre, masques blancs, rotation, binarisation (noir sous le seuil ; pour un objet photographié sur fond clair, silhouette pleine, voir `silhouette`), retrait des composantes connexes de moins de `tailleMini` pixels (lettres de renvoi, poussières, bouts de motifs voisins), recadrage avec 4 px de marge.
2. `vectoriser.mjs` : imagetracerjs 1.2.6 (domaine public), deux couleurs, couche noire seule, trous rattachés à leur forme, un seul chemin en pair-impair, coordonnées entières.
3. `rejouer.py` : assemble les fiches et les tracés dans `src/donnees/<aire>.json` et dessine les planches de contrôle.
4. `controle.py` : une planche par planche de l’ouvrage (`controle/<aire>/<source>-NN.png`), découpe à gauche, tracé à droite (re-rastérisé depuis le chemin final). Dans la découpe, ce que le nettoyage a retiré est en rouge : on doit n’y voir que des lettres et des voisins, jamais une partie du motif.

## `aires/<aire>.json`

- `aire` : identifiant de l’aire ; `prefixe` : début obligatoire des identifiants (`mq-`, `po-`, `nc-`, `va-`).
- `sources` : pour chaque ouvrage, le nom du fichier PDF et son adresse de téléchargement (`telechargement`), ou, quand le PDF n’est pas libre, les images de pages à assembler (`images` : modèle d’adresse avec `{page}`, première et dernière page imprimée, résolution en ppp).
- `communs` : champs identiques pour tous les motifs de l’aire (langue, aire, supports, techniques, objets, statut d’usage, licence du tracé) ; un relevé les remplace dans sa `fiche`.
- `releves` : un objet par motif.
  - `id` : préfixe de l’aire, ouvrage, puis planche et figure (`mq-handy-<planche en chiffres>-<groupe en minuscule, ou x>-<lettre ou numéro>`).
  - `pagePdf` (à partir de 0), `zoom` (4 par défaut, 8 ou 10 pour les petits détails).
  - `cadre` : `[x0, y0, x1, y1]` en pixels du rendu à ce zoom, sur la page telle qu’imprimée.
  - `rotation` : en degrés, sens horaire (90 pour les planches imprimées à l’italienne).
  - `masques` : rectangles `[x0, y0, x1, y1]` blanchis, en pixels de la découpe avant rotation.
  - `seuil` (140 par défaut, plus haut pour les traits fins et gris), `tailleMini` (350 par défaut, plus bas quand le motif a de petits éléments, en pixels au zoom du relevé).
  - `sansBord` (facultatif) : écarte aussi les taches qui touchent le bord du cadre (contour d’une jambe ou d’un visage qui traverse la découpe).
  - `silhouette` (facultatif, pour une photographie) : `{"flou": 1.5, "trouMaxi": 150}`. L’image est lissée (flou gaussien, en pixels), seuillée, puis les trous intérieurs de moins de `trouMaxi` pixels (reflets sur le bois) sont bouchés ; les plus grands (jours à travers l’objet) restent ouverts. Le tracé est le contour plein de l’objet ; la fiche le dit dans son contexte. La chaîne exporte aussi la photographie détourée par cette silhouette (spec 020) : `public/photos/<id>.webp`, niveaux de gris étirés sur l’objet, fond transparent, 720 px au plus, cadrée comme le tracé ; la fiche la montre (« Sculpture | Contour »). `photo: false` l’empêche, `photo: true` la demande sans silhouette. `image` : `"dessin"` ou `"gravure"` quand l’image de la source n’est pas une photographie (la fiche dit alors « Dessin de… », « Gravure de… »).
  - `fiche` : nom tel que la source l’écrit (apostrophe typographique), autres noms, île (seulement si la source la donne), type (le sujet), `techniques` (spec 019, si elle diffère de `communs` : `tatouage` ; `sculpture`, la pièce sculptée entière, tiki, statue, pommeau, flèche faîtière, tambour ; `gravure`, décor incisé, en creux ou en bas-relief sur un objet ; `petroglyphe` ; `peinture` ; `sable`), `dires` (traduction ou sens, seulement quand la source les donne), `releve` (planche, figure, page imprimée, contexte : traduction de la légende). Quand la source ne nomme pas le motif : `sansNom: true` et un titre descriptif court en français dans `nom` (jamais un nom inventé dans une langue du Pacifique).

## Ajouter un motif

1. Repérer l’élément et sa lettre dans l’« Explanation of plates » ; l’écarter en cas de doute sur la lettre.
2. Ajouter l’objet dans `aires/<aire>.json`, rejouer la planche avec `--aire` et `--planche`, regarder la planche de contrôle (grande taille au besoin).
3. Corriger cadre, masques, seuil ou taille mini tant que le tracé n’est pas fidèle : aucune lettre ni morceau de voisin, rien du motif qui manque.
4. Rejouer le tout.
