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

- Sculptures (dépouillement du 5 décembre 2026, en silhouette avec l’image) : Edge-Partington 1890, pl. 41, n° 1 (massue), 42, n° 3 (repose-pied d’échasse), 47, n° 2 (*Tikihe Atua*, « A god ») et 6 (éventail), 48, n° 1 (écope) ; British Museum 1910, fig. 129, n° 7 et 8 (pilons), 138 (repose-pied, face et profil), 146 (tête de massue) ; Linton 1923, pl. LIII (quatre pilons à tête de tiki, deux vues chacun), pl. LV, a à c (statuettes de pierre, face et profil), pl. LXVIII, B 1 et B 2 (repose-pied, face et profil), pl. LXIX, a et d (*uu*), e (*parahu*), g (*kouvai*, Hiva Oa). Écartés : pl. LIII, n° 3 et 8 (pilons clairs), pl. LXVIII, B 3 (« made for sale »), pl. LXXXIV et LXIX, B (pièces modernes), Edge-Partington pl. 12, n° 1 et 2, 41, n° 2, 42, n° 4 et 5, 43 (dessins pâles).

### Polynésie française (Société, Australes, Tuamotu, Gambier ; hors Marquises)

- Spec 023 : Edge-Partington et Heape, *Album*, 1890, pl. 5, 6, 9, 11, 14, 24, 26, 28 et 33 (Ra’ivavae, Tahiti, Ra’iatea, Gambier) ; Parkinson 1773, pl. XIII ; Hawkesworth 1773, pl. IX et X. Écartés : pilon et grande herminette de Hawkesworth (gravures qui mêlent plusieurs objets) ; aucun dieu de Mangareva dans une source libre.

Dépouillement du 5 décembre 2026. Règle : un motif n’entre que si la source le place dans l’une de ces îles ; les figures sans île, ou que la source rattache aux îles Hervey (Cook), restent dehors.

- Hjalmar Stolpe, « Entwickelungserscheinungen in der Ornamentik der Naturvölker », *Mittheilungen der Anthropologischen Gesellschaft in Wien* 22, 1892 (volume complet `stolpe-1892-volume.pdf`, article en pages 142 à 195 du PDF ; page imprimée = page PDF − 123). Retenus : fig. 30, 53, 56, 57. Écartés : fig. 25 et 28 (Ra’ivavae, mais relevés par frottage, trop granuleux pour un tracé fidèle), fig. 21 et 22 (gravures ombrées d’objets entiers), fig. 24, 26, 27, 29, 31 à 47 et 54, 55 (île non donnée : Stolpe range ces objets « en forme de pagaie » parmi ceux des îles Hervey et Tubuai), fig. 16 à 20, 44, 48 à 52 (Mangaia, îles Cook).
- Robert T. Aitken, *Ethnology of Tubuai*, Bishop Museum Bulletin 70, 1930. Retenus : fig. 1 c et 2. Les planches sont des photographies.
- James Edge-Partington et Charles Heape, *An Album of the Weapons, Tools, Ornaments, Articles of Dress etc. of the Natives of the Pacific Islands*, première série, Manchester, 1890 (archive.org, `albumofweaponsto04edge`). Statut : planches « drawn and described » par Edge-Partington (1854-1930) ; Heape, coéditeur, est mort en 1926 selon le Manchester Museum, qui conserve sa collection (blog Ancient Worlds, 4 août 2014 ; aucune autre source trouvée). Dessins à la plume, légendes manuscrites ; planche N = page PDF 28 + 2N à partir de la pl. 15 (26 + 2N avant ; 2N + 32 pour les Nouvelles-Hébrides). L’index des lieux (PDF 10) renvoie « RAIVAVAI » à « HIGH I. ». Retenus : pl. 11, n° 3 et pl. 12, n° 4 (Ra’ivavae), pl. 16, n° 2 (tambour, Ra’ivavae), pl. 20, n° 2 (A’a de Rurutu, face et profil), pl. 21, n° 2 (idole de corail), pl. 24, n° 5 à 9 (ti’i et ornement de pirogue, Tahiti), pl. 26, n° 1 (*fare-na-atua*) et 2 (*Tahiri Anunaehau*), pl. 32, n° 1, 3, 4, 7 (« Tahitian Group », sans île). Écartés : objets donnés pour Rarotonga, Mangaia, les îles Hervey ou Aitutaki, pièces lisses, dieux de vannerie.
- British Museum, *Handbook to the Ethnographical Collections*, 1910 (voir Vanuatu). Retenus : pl. VIII (A’a de Rurutu, « Tangaroa Upao Vahu », photographies de face et de dos), fig. 129, n° 4 à 6 (pilons de Tahiti), fig. 141 (sanctuaire d’une déesse). Écarté : fig. 139 (« Oro », bois gainé de tresse, sans sculpture).
- Sydney Parkinson, *A Journal of a Voyage to the South Seas*, 1773, pl. XIII (dessinée par S. H. Grimm, gravée par W. Darling en 1773 ; explication p. 75-76) : n° 7 (*ebupa*), 10 et 11, sans île (« Otaheite, & of the adjacent Islands »).
- John Hawkesworth, *An Account of the Voyages…*, 1773, vol. 2, pl. 12 : les deux manches de chasse-mouches « made in Otaheite » (explication des planches, vol. 1, p. xxxvi). Écartée : la pièce du centre (« Island Ohiteroa », losanges hachurés).
- Henry Ling Roth, « Tatu in the Society Islands », *JAI* 35, 1905, pl. XXIII, fig. 1 : tatouage des fesses, Tahiti (dessins de l’expédition de Cook), nommé *towmarro* et *avaree* d’après J. R. Forster cité p. 284.
- Second dépouillement : Edge-Partington 1890, pl. 8 et 9, n° 1 à 3 (pagaies), 11, n° 2 (louche), 15 (*pahu*, « Drum »), Ra’ivavae par l’index (« RAIVAVAI », voir plus haut) ; pl. 34, n° 4 et 5 (pilons, Tahiti) ; Aitken 1930, fig. 40 c (pilon à deux ergots de Ra’ivavae, face et profil). Écartés : Aitken, fig. 40 b (« importation from Tahiti »), fig. 39 b et c (chiffres de renvoi dans le dessin).
- Les gravures du XVIIIe siècle (Parkinson, Hawkesworth) sont retenues bien que leurs graveurs n’aient pas de date de mort sourcée : actifs en 1773, ils sont morts avant 1956.
- Examinés sans relevé possible : Read 1892 (gravures d’objets, la planche XIV d’ornements est de Mangaia) ; Hall 1921, Brigham 1911, Handy 1927 (photographies) ; Stokes 1910 (pétroglyphes en photographies inexploitables) ; Ratzel 1886 (illustrateurs non tous identifiés) ; Caillot 1909 (Gallica, accès automatique refusé). Greiner 1923 (*Polynesian Decorative Designs*) et W. C. Handy 1927 (*Handcrafts of the Society Islands*) ne sont accessibles que sur HathiTrust : à reprendre à la main.

### Vanuatu

- Robert Henry Codrington, *The Melanesians*, 1891. Retenus : fig. 30 (deux décors incisés d’ornements d’oreille des îles Banks, déroulés) et 31 (décor d’une canne d’Aurora). Écartés : fig. 8 (dessin des chapeaux *lano* sur un fond hachuré qui ne se sépare pas du dessin), fig. 4 à 6, 9 et 18 (gravures ombrées).
- A. Bernard Deacon, « Notes on some islands of the New Hebrides », *JRAI* 59, 1929 (volume complet). Retenu : fig. 3, la peinture *et-sa*. Numérisation à basse définition (environ 1,4 pixel par point).
- Codrington 1891, fig. 33 (p. 337, page PDF = imprimée + 21) : les deux tambours debout d’Ambrym, gravure d’après une photographie du capitaine Acland (1847-1924), en silhouette avec l’image de la gravure (`"image": "gravure"`). Codrington ne nomme pas le tambour d’Ambrym (« kore » et « singsing » sont d’autres îles).
- British Museum, *Handbook to the Ethnographical Collections*, 1910 (T. A. Joyce, O. M. Dalton, sous C. H. Read ; page PDF = imprimée + 31 vers la p. 130, + 33 aux p. 136-138). Retenus : fig. 116 (gong de Malekula, photographie), fig. 108, n° 1 (et sa tête vue de dessus), 2 et 3 (massues de Tanna et d’Erromango, gravure). Écartés : fig. 108, n° 4 (tête trop pâle, contour ouvert), fig. 118 (restes humains).
- W. H. R. Rivers, *The History of Melanesian Society*, vol. 1, 1914. Retenus : huit couteaux à pouding *igot* d’Ureparapara (pl. V, A 1, A 4, B 6, B 7 ; pl. VI, C 1, C 3, C 4 ; pl. VII, D 1), photographies sans photographe nommé, en silhouette avec la photo. Interdites : pl. III, IV et XIV (photographies de Palmer et Durrad, dates introuvables). Écartés : pl. V, B 9 et pl. VI, C 6 (autre île ou provenance inconnue), pl. VII, E 1 à 4 (copiés d’Edge-Partington), pl. X (masque *wis* : une frange de feuilles, sans silhouette utile).
- Edge-Partington et Heape, *Album*, 1890 (planche N = page PDF 2N + 32 pour les Nouvelles-Hébrides ; statut : voir Polynésie). Retenus : pl. 139, n° 1 (massue à visage, Pentecôte) et 8 (massue, Tanna), pl. 144, n° 1 (figure sculptée, Malekula), pl. 151, n° 3 (décor gravé d’un ornement d’oreille en bambou, îles Banks) et 9 (couteau à pouding, Mota). Écartés : pl. 139, n° 2 (croquis hachuré), pl. 140 (îles données « probably »), pl. 143 (traits cassés, masque de feuilles ; n° 4, crâne), pl. 144, n° 3 (os humain).
- Edge-Partington 1890, second dépouillement : pl. 139, n° 3 (Ambrym), 5, 11, 12 (Erromango), 6 (Tanna), 7 (« Lepers I. », île non rattachée), 9 (Malekula), 10 (Pentecôte). Écartés : pl. 145, n° 1, 2, 6, 8 (bambous gravés en photographie à trame). British Museum 1910, fig. 121 (herminette double d’Ambrym). Sarasin, *Atlas*, 1929, Taf. 55, fig. 14 (massue des Nouvelles-Hébrides recueillie à Lifou, sans île).
- Speiser, *Two Years with the Natives in the Western Pacific*, 1913 (auteur mort en 1949) : les tambours photographiés près de Port Sandwich (PDF 177) ne se détachent pas du feuillage ; aucun relevé.
- Tanna : aucune source libre ne montre de tambour sculpté ; Humphreys 1926, p. 66, écrit qu’il n’y a « no art beyond the crudest tracing of a design on the tapa belts ». Les massues du British Museum et d’Edge-Partington en tiennent lieu.
- Écartés : Humphreys, *The Southern New Hebrides*, 1926 (statut juridique non établi : dates de Clarence Blake Humphreys introuvables) ; Codrington, fig. 5 et 6 (losanges hachurés : le remplissage donne des bords déchiquetés) ; Cook, *A Voyage towards the South Pole*, 1777, pl. XVIII (objets de Malekula et de Tanna sans île par numéro) ; Lamb, *Saints and Savages*, 1905 (photographies de J. W. Mansfield, vivant en 1930) ; Schmeltz et Krause, *Museum Godeffroy*, 1881 (lithographe W. Gummelt sans dates) ; Speiser, *Ethnographische Materialien*, 1923, et Deacon, *Malekula*, 1934 (pas de numérisation libre accessible).
- **Les dessins sur le sable** (Deacon, « Geometrical drawings from Malekula and other islands of the New Hebrides », *JRAI* 64, 1934, domaine public) n’ont pas de numérisation libre accessible : seul JSTOR les diffuse. Avec le PDF de l’article déposé dans `outils/sources/scans/`, ils peuvent entrer dans le corpus, avec leur ordre de tracé.

### Nouvelle-Calédonie

- Marius Archambault, « Note sur l’épigraphie des monuments lithiques de la Nouvelle-Calédonie », *Comptes rendus de l’Académie des inscriptions et belles-lettres* 53, 1909, p. 134-144 (auteur mort en 1920). Le PDF de Persée est derrière un captcha : `rejouer.py` assemble les images de pages que Persée sert librement (clé `images` de la source ; page PDF 0 = p. 134). Retenus : les 47 pétroglyphes des fig. I et II (p. 138 et 139). Ils n’ont pas de nom : titres descriptifs, et la lecture d’Archambault (« croix de Malte », « barque », « serpent »…) va dans le contexte, citée comme la sienne, jamais comme un sens. Le type suit le classement d’Archambault (armes et instruments en `objet`). Archambault (p. 135) attribuait ces gravures à un peuple antérieur aux Kanak ; cette hypothèse de 1909 n’est pas reprise, les fiches portent le statut d’usage `kanak`. Les fig. 9, 23 et 32 ne sont pas commentées dans le texte.
- Fritz Sarasin, *La Nouvelle-Calédonie et les îles Loyalty*, traduit par Jean Roux, 1917 (auteur mort en 1942, traducteur en 1939). Retenus : fig. 35, le tatouage « frégate » des femmes (nom donné en français seulement) ; fig. 98 a et b, deux flèches faîtières de la région de Kanala, entières, et leurs quatre éléments nommés sur le dessin et traduits p. 175-176 (Bennon, Sindja, Püëschembe, Menekio). Les étiquettes manuscrites sont masquées. Statut `accord-coutumier` pour les flèches : « certaines familles ne doivent arborer sur leurs cases que l’une ou l’autre forme de flèche » (p. 176). Fig. 172 : les deux panneaux de bois gravés de losanges qui flanquent la porte d’une case de Nathalo (Lifou), d’après une esquisse de Sarasin (p. 278), motif gravé seul. Les autres figures sont des photographies.
- Fritz Sarasin, *Ethnologie der Neu-Caledonier und Loyalty-Insulaner*, *Atlas*, 1929 (e-rara, Public Domain Mark). Les images de pages viennent du serveur IIIF d’e-rara en pleine définition (environ 2 700 × 3 600 pixels, clé `images`, page PDF 0 = Taf. 41, 4 = Taf. 42, 8 = Taf. 43), plus nettes que le PDF. Retenues : 22 flèches faîtières photographiées (Taf. 41, fig. 2 à 5, 7 à 9, 11 à 13 ; Taf. 42, fig. 1 à 6, 10, 11 ; Taf. 43, fig. 1 à 4), relevées en **silhouette** (option `silhouette`) : le contour seul, sans le détail sculpté, ce que dit le contexte de chaque fiche. Seulement des objets du musée de Bâle (rapportés par Sarasin et Roux) ou photographiés sur place par Sarasin ; les clichés des autres musées (Stuttgart, Paris, Bordeaux, Dresde, Toulouse, Nouméa) sont laissés de côté. Taf. 43, fig. 8 et 9 : les mêmes schémas que les fig. 98 a et b de 1917, déjà relevés ; fig. 5 à 7 : poteaux de cérémonie.
- Sarasin, *Atlas*, 1929, autres planches (dépouillement du 5 décembre 2026 ; numérisation `sarasin-1929-atlas-planches.pdf` : les 9 pages des Taf. 41 à 43, puis les Taf. 27, 38, 39, 40, 52 à 55, 64 à 66, 69 et 70, clé `images.autres`). Seulement des objets légendés « Bâle », en **silhouette avec la photographie** (spec 020) : haches-ostensoirs (Taf. 27, fig. 1 à 3), chambranles (Taf. 38, fig. 1, 2, 5 ; Taf. 39, fig. 2 et 9), sommet de poteau central, piliers et planches de case (Taf. 40, fig. 1, 3 à 6), massues (Taf. 52, fig. 1, 7 à 9 ; Taf. 53, fig. 1, 11, 12 ; Taf. 54, fig. 1 à 5 ; Taf. 55, fig. 2, 4, 8, 11, 15 et 14, celle-ci venue des Nouvelles-Hébrides, rangée au Vanuatu), bambou gravé de Tchambouenne (Taf. 64, fig. 8), masques (Taf. 65, fig. 2, 4, 5 ; Taf. 66, fig. 2 à 4), figures (Taf. 69, fig. 3 à 5 ; Taf. 70, fig. 1 et 7). Les relevés de 1929 photographiés ne nomment pas de photographe : photographies publiées il y a plus de 70 ans. Écartés : objets d’autres musées, Taf. 53, fig. 2 (fibres soudées à la voisine), Taf. 39, fig. 10, Taf. 52, fig. 5 et 6, Taf. 53, fig. 3 et 9, Taf. 55, fig. 3, 7, 13, Taf. 64, fig. 6 (voisines soudées, fond ou fibres, ou objet sans décor). Les chambranles de 1917 (fig. 17, 79, 97) restent écartés : photographies en place, le relief ne se détache pas du mur.
- British Museum, *Handbook*, 1910 : fig. 102 (hache cérémonielle à lame de jade), 107 (deux massues), 120 (masque). Écartée : fig. 101 (herminette de travail, sans décor).
- Edge-Partington 1890 : pl. 129, n° 1 (masque) et pl. 133, n° 4 (figure), en tracé.
- Écartés : Sarasin, *Atlas* de 1929, Taf. 49, fig. 6 et 7 (tatouages de femmes dessinés sur le visage et le corps : le tatouage ne se sépare pas du dessin du corps) et fig. 8 (la frégate, même modèle que la fig. 35 de 1917, à plus basse définition). Ratzel, *Völkerkunde*, t. 2, 1886, p. 268 (gravure ombrée de flèches et d’un chambranle superposés, graveur non identifié). Lambert, *Mœurs et superstitions des Néo-Calédoniens*, 1900 (gravures de Marichal, dont les dates sont introuvables : statut non établi). Edge-Partington 1890, pl. 132-133 (gravures d’objets trop petites). Leenhardt, *Notes d’ethnologie néo-calédonienne*, 1930 (domaine public, auteur mort en 1954) : pas de numérisation accessible automatiquement, à reprendre à la main.

### Nouvelle-Zélande (art maori)

Dépouillement du 5 décembre 2026 (spec 021). Aucune île donnée par les sources. Pas de moko (tatouage facial propre à une personne) ni de tête conservée.

- British Museum, *Handbook*, 1910, chapitre Nouvelle-Zélande (p. 170-181). Retenus : fig. 8 (*Toki*), 11 (*Tau-ihu*), 28 (entonnoir sculpté), pl. IX, a, b, f, g, h (*Tiki* de jade ; la légende nomme le plus grand sans dire lequel, le nom n’est donc attribué à aucun), fig. 153 et 154 (boîtes à plumes), 155 (linteau), 158 à 162 (massue, couteau à dents de requin, *Whakapapa*, *Pu-kaea*, flûtes). Écartés : fig. 151 (collier fait d’un crâne humain), fig. 152 (figure de maison dont la légende porte sur le moko sculpté), fig. 156 et 157 (maison d’après Angas, hameçons), trois *tiki* de la pl. IX (cordons et chevilles).
- Sydney Parkinson, *Journal*, 1773, pl. XXVI (dessinée par S. H. Grimm, gravée par T. Chambers) : n° 2, 15, 17 à 20, 24, 25, 27 (pagaie, proue, *Patta-pattoo*, hache, sifflet, trompette, écope). Écartés : n° 13, 14 et 26 (Terre de Feu ou Nouvelle-Hollande), n° 16 (masques superposés).
- Augustus Hamilton, *The Art Workmanship of the Maori Race in New Zealand*, Dunedin, 1896 (auteur mort en 1913), première partie seulement : photographies d’objets de musée sans photographe nommé. Retenus : pl. VII et VIII (*Tau-rapa*, fig. 13 à 17), pl. X (*Tau-ihu*, fig. 21 et 24). Les numéros de figure suivent la liste des planches (ils ne sont pas imprimés sur la planche). Écartés : pl. I à IV et VI (photographies pâles ou ombres portées), pl. V (fig. 9 et 10, photographes nommés : S. Percy Smith, Burton Brothers), pl. IX (trop floue), pl. X, fig. 22 et 23 ; la deuxième partie, où la préface remercie des photographes dont les dates ne sont pas établies.
- Edge-Partington 1890 : la numérisation utilisée s’arrête à la pl. 190 ; la section Nouvelle-Zélande (pl. 367 à 391 d’après l’index) n’y est pas.

### Fidji

Dépouillement du 5 décembre 2026 (aire ajoutée par la spec 021). Aucune île sauf quand la légende la donne.

- Edge-Partington et Heape, *Album*, 1890, section Fiji (pl. 81 et 97 à 125). Retenus : massues (pl. 98, n° 9 *Malomo* ; 99 ; 100, n° 1 *Toka*, « Airou » d’après Wilkes ; 101, n° 2 et 4 ; 102, n° 2 ; 104, n° 1, 3, 7, 8 ; 81, n° 7), lances (pl. 107, n° 1 et 7), *Tanoa* (pl. 109, Viti Levu), plats et bols à bord incisé (pl. 111, n° 8 ; 112, n° 3, 4, 6, 11, 13), fourchette sculptée (pl. 123, Viti Levu ; la note prévient que des Blancs en fabriquaient pour les voyageurs), blocs à imprimer le tapa (pl. 121, n° 1 ; 124, n° 2 ; le n° 1, trop dense, donne un tracé trop lourd). Écartés : objets que la note dit tongiens ou introduits de Tonga (pl. 81, n° 1, 5, 6 ; 102, n° 3 et 4 ; 103, n° 4 et 5 ; 115 ; 119, n° 1), pl. 98, n° 14 (îles Banks), pl. 105, n° 1 (lieu douteux), pl. 97 (massue à dents humaines), croquis trop pâles ou hachés (pl. 100, n° 2 ; 101, n° 1 ; 104, n° 2, 6, 10, 13, 14, 16, 17 ; 105 ; 107, n° 4 et 6 ; 111, n° 1, 5, 6 ; 112, n° 1 et 5 ; 119, n° 2, 3, 7).
- British Museum, *Handbook*, 1910 : fig. 4 (massue incrustée, au milieu) et fig. 106, b à g (massues, photographies). Écartés : fig. 106, a (lame ouverte), fig. 4, à droite.
- William T. Brigham, *Ka Hana Kapa*, Honolulu, 1911 (publié aux États-Unis ; auteur mort en 1926) : masi fidjien des pl. 15 (Taveuni, en bas) et 16 (en haut). Écartés : pl. 11 et 15 en haut (photographies granuleuses : tracés bruités et trop lourds), pl. 34, en bas (la planche n’est pas numérotée : rien ne prouve que l’échantillon est celui de Fidji), pl. 10, 12, 13, 14, 16 en bas (photographies trop texturées).
- Écartés : Thomson, *The Fijians*, 1908 (photographies de Waters, Suva, dates introuvables) ; Williams, *Fiji and the Fijians*, 1858 (gravures d’Elizabeth Farmer, dates introuvables) ; Wilkes, 1845, vol. 3 (natures mortes ombrées, sans silhouette propre) ; Hocart, *Lau Islands*, 1929 (pas de numérisation libre).

### Tonga

- Edge-Partington et Heape, *Album*, 1890 : massues (pl. 81, n° 5 et 6 ; 82, n° 2, 3, 4, 7 ; 83, n° 1, 4, 5 ; 84, n° 1, en os de baleine ; 85, n° 1, 2, 4), figure de bois (pl. 86, n° 2, d’après Cook 1784), bol à kava de Nukualofa (pl. 87, n° 1). Planches titrées « Samoa » mais que la note dit tongiennes : pl. 70, n° 2, 4 à 6 (« These are all Tongan ») et le décor du dos du n° 5, en tracé ; pl. 78, n° 1 (« The carving on this is Tongan »). Écartés : pl. 93, n° 4 (note imprimée « Tongan », légende manuscrite « in all probability Samoan »), pl. 82, n° 1 et 93, n° 1 (Rotuma), pl. 81, n° 1, 3, 4, 7 (Fidji), pièces lisses (pl. 82, n° 5, 6 ; 83, n° 2, 3 ; 84, n° 2, 3 ; 85, n° 3 ; 86, n° 4).
- Écartés : Gifford, *Tongan Society*, et McKern, *Archaeology of Tonga*, 1929 (pas de PDF libre).

### Samoa

- Te Rangi Hiroa (Peter H. Buck), *Samoan Material Culture*, Bishop Museum Bulletin 75, Honolulu, 1930 (publié aux États-Unis ; auteur mort en 1951 ; page imprimée = page PDF − 13). Retenus : motifs nommés du tatouage des hommes (fig. 329, d, f, g, h, i, j, l à p) et des femmes (fig. 337, a, g, k, m, n, o, p ; noms donnés par un jeune tatoueur que Buck juge « pas tout à fait fiable », ce que disent les fiches), bols à kava (pl. IX, a à d ; pl. X, a et d), massues (pl. LII, 3 à 6), décors de massue (fig. 317, a à d). Écartés : fig. 317, e à h (« probablement tongiens »), fig. 318 (frottis de Churchill), fig. 330 à 336 (dos entiers), pl. LI et pl. LII, n° 2 (massue « probablement de Tonga »).
- Edge-Partington 1890 : pl. 71, n° 3 ; 73, n° 3 et 5 (Tutuila) ; 74, n° 2 (Tutuila) ; 93, n° 3 et son décor agrandi. Écartés : pl. 71, n° 1, 2 (notes contradictoires) et 6 (Buck : les massues très sculptées dites samoanes sont souvent tongiennes ou fidjiennes), pl. 72 et 75, 76, 89 à 91 (hors sujet), Rotuma.
- Statut `accord-coutumier` : Copyright Act 1998, article 29 (lu sur WIPO Lex le 5 décembre 2026).
- Écartés : Krämer, *Die Samoa-Inseln*, 1902-1903 (statut des photographes non établi) ; Marquardt 1899 (introuvable) ; Churchill 1917 (attributions incertaines).

### Îles Cook

- Edge-Partington et Heape, *Album*, 1890 (« Hervey or Cook Islands ») : herminettes cérémonielles de Mangaia (pl. 12, n° 3 ; pl. 13, n° 1 et 2), massues en pagaie de Mangaia (pl. 6, n° 2 à 4), figures de Rarotonga (pl. 20, n° 1 *Taria-nui* « Great-Ears » ; pl. 21, n° 3 et 6 ; pl. 23, n° 6). Écarté : pl. 25, n° 1 (« probably from the Hervey Group »).
- British Museum, *Handbook*, 1910 : fig. 129, n° 9 (pilon, Mangaia).
- John Williams, *A Narrative of Missionary Enterprises in the South Sea Islands*, Londres, 1837 (auteur mort en 1839 ; gravures sur bois de George Baxter, mort en 1867) : p. 118 (idole nationale et dieu des pêcheurs de Rarotonga), p. 264 (deux haches à manche sculpté, sans île : le texte de la page ne la nomme pas).
- Écartés : Te Rangi Hiroa, *Arts and Crafts of the Cook Islands*, 1944 (prêt numérique seulement).

### Hawaï

- Edge-Partington et Heape, *Album*, 1890 (« Sandwich Islands », sans île) : pl. 54, n° 1 et 2 et pl. 55, n° 3 et 4 (armes bordées de dents de requin), pl. 55, n° 17 (grande figure d’un *marai*), pl. 58, n° 1 à 8 (figures, bols à figures, *pa inamona* « plat à sel », siège), pl. 60, n° 1 à 5, 7, 8 (estampilles de bambou et battoirs à tapa). Écarté : pl. 60, n° 6.
- Brigham, *Ka Hana Kapa*, 1911, pl. 9 : seize motifs de kapa imprimés à l’estampille de bambou (n° 1, 2, 3, 6, 9, 10, 14, 16, 24, 35, 36, 47, 52, 54, 67). Écartés : n° 34 (un filet trop mince), battoirs des pl. 2 à 4.
- British Museum, *Handbook*, 1910 : fig. 36, 140, 143 (figures et bol à figures, photographies).
- Organisations : le site du Bishop Museum a refusé l’accès automatique ; rien n’en est dit.

### Rapa Nui

- William J. Thomson, « Te Pito te Henua, or Easter Island », *Report of the U.S. National Museum for 1889*, Washington, 1891 (publication fédérale). Retenus : pl. XXIII, a, b, c, f, g, h (pétroglyphes d’Orongo), pl. L, 1 à 3 (*moai*), pl. LII, 1 et 2 (*Ua*) et 3 (*Mata Kao-kao*, la pale à visage), pl. LIII, 1, 2 (*Ao*) et 4, fig. 15 et 16 (statues de pierre). Écarté : pl. LIII, 3 (*Timoika*, photographie trop granuleuse).
- Edge-Partington et Heape, *Album*, 1890, pl. 2, n° 1 à 6 (figures de bois) et pl. 3, n° 1 (gorgerin), 3 (pagaie de danse) et la tête grossie du n° 4. Écartés : pl. 1 (statue en crayon ombré, tracé en pâtés), pl. 3, n° 4 entier (un trait trop fin). Les signes rongorongo de la pagaie et du gorgerin sont masqués.
- British Museum, *Handbook*, 1910 : fig. 147 (figure de bois, de face et de profil).
- Écarté : Routledge, *The Mystery of Easter Island*, 1919 (dates de mort de tous les auteurs et photographes non établies).

### Palaos

- J. S. Kubary, *Ethnographische Beiträge zur Kenntnis des Karolinen Archipels*, Leyde, 1895 (Kubary mort en 1896, J. D. E. Schmeltz en 1909) : pl. XL, fig. 13 à 15 et 18, pl. XLI, fig. 2, 4, 8 et 9, pl. XLII, fig. 2 (peintures et gravures des maisons d’hommes *bai*). Écartés : pl. XL, fig. 17 et pl. XLIII, fig. 3 (scènes sexuelles), pl. XLV et XLVI (trame de demi-teinte), tracés illisibles.
- A. Krämer, *Palau*, vol. 3, Hambourg, 1926 (Krämer mort en 1941, E. Krämer-Bannow en 1945, G. Thilenius en 1937 ; dessinateurs anonymes du musée de Hambourg, publiés il y a plus de 70 ans) : abb. 26 (onze motifs de tatouage nommés et traduits), abb. 35 et 36 (louches sculptées).
- Edge-Partington et Heape, *Album*, 1890 : pl. 181 et 182, n° 1 à 3 et 9.
- Écartés : Krämer, *Palau* vol. 1, 2 et 5 (rien de propre à relever), *dilukai* (photographies non relevées).

### Carolines

- Kubary 1895 : pl. VI, fig. 6 a à g (motifs des maisons de Yap), pl. IX, fig. 2 (chevron sculpté de Fefan), pl. XI, fig. 8 (anneaux tatoués de l’avant-bras, Sonsorol). Écartés : pl. XI, fig. 1, 3, 4 et 6 (corps entiers tatoués), pl. IX, fig. 6 et 7 (tracés écrasés).
- Edge-Partington et Heape, *Album*, 1890 : pl. 179, n° 1 et 2 (herminette, pagaie de danse des Mortlock).

### Papouasie-Nouvelle-Guinée

- A. C. Haddon, *The Decorative Art of British New Guinea*, Dublin, 1894 (Haddon mort en 1940 ; planches lithographiées par Edwin Wilson, mort en 1915 ; figures d’après des photographies anonymes) : pl. V à XII et figures du texte (tambours, boucliers, pipes en bambou, spatules à chaux, manches de pagaie du Massim). Écartés : figures d’après les photographies d’H. Oldland et de J. W. Lindt (dates de mort non établies), *gopi* (rhombes sacrés), tablettes et masques d’une maison des hommes (*eramo*), tracés illisibles.
- Emil Stephan, *Südseekunst*, Berlin, 1907 (Stephan mort en 1908 ; planches sans auteur nommé) : piliers de maison, pagaies et masques *lorr* de Nouvelle-Irlande, pagaies de Buka.
- Richard Parkinson, *Dreißig Jahre in der Südsee*, Stuttgart, 1907 (Parkinson mort en 1909, B. Ankermann en 1943) : boucliers sulka, masque *kepong*, bol et bandes décoratives des îles de l’Amirauté.
- British Museum, *Handbook*, 1910. Écartée : fig. 119 (sculpture d’un « temple » de Nouvelle-Irlande, par prudence).

### Détroit de Torres

- Haddon 1894 : pl. I (tambours *warup*, imprimée en blanc sur noir : option `inverse`), pl. III et IV (animaux gravés, harpons *wap*, charme à dugong *dĕger*), figures du texte (peignes).

### Îles Salomon

- Edge-Partington et Heape, *Album*, 1890 : pl. 155 à 165 (îles Santa Cruz : massues, appuie-tête, bols, flotteurs, *taluna*).
- H. B. Guppy, *The Solomon Islands and their Natives*, Londres, 1887 (Guppy mort en 1926) ; Boyle Somerville, « Ethnographical notes in New Georgia », *JAI* 26, 1897 (Somerville mort en 1936 ; dessins d’habitants anonymes) ; C. E. Fox, *The Threshold of the Pacific*, Londres et New York, 1924 (publié aux États-Unis avant 1931) ; Codrington 1891 ; British Museum 1910.
- Écartés : Codrington, fig. 16 (étui à reliques de *tindalo*), fig. 10 et dessins d’*adaro* (dessins sur papier), British Museum fig. 112 (crâne), planches 191 à 238 d’Edge-Partington (absentes de la numérisation).

### Îles Marshall et Kiribati

- A. Krämer, *Hawaii, Ostmikronesien und Samoa*, Stuttgart, 1906 (Krämer mort en 1941 ; dessins d’E. Krämer-Bannow, morte en 1945) : Marshall, fig. 37 (ornements de tatouage), fig. 39 a ; Kiribati, fig. 20 (*ubudu*), fig. 27 (tatouages des bras et des mollets).
- Edge-Partington et Heape, *Album*, 1890 : pl. 171 (épées à dents de requin, « Kingsmill Islands ») ; British Museum, *Handbook*, 1910 : fig. 137 h et i.
- Écartés : cartes de navigation *medo* (fig. 44 : leur lecture est tenue secrète, selon Krämer), corps et visages tatoués entiers, motifs de nattes (le tressage n’est pas une technique de l’appli).

### Niue, Tuvalu, Tokelau, Rotuma

- Niue : E. M. Loeb, *History and Traditions of Niue*, Honolulu, 1926 (publié aux États-Unis) ; Edge-Partington et Heape, *Album*, 1890, pl. 63 à 67 ; British Museum 1910. Écartés : objets à liens de cheveux humains.
- Tuvalu : C. Hedley, « General account of the atoll of Funafuti », *Australian Museum Memoir* III, 1897 (Hedley mort en 1926). Écartées : planches XIII et XIV (dessinateur N. Hardy, date de mort non établie).
- Tokelau : J. J. Lister, « Notes on the natives of Fakaofu », *JAI* 21, 1892 (Lister mort en 1927). Écartés : tatouages de poitrine (figures de parents défunts, selon Lister).
- Rotuma : J. S. Gardiner, « The natives of Rotuma », *JAI* 27, 1898 (Gardiner mort en 1946) ; Edge-Partington 1890 ; British Museum 1910.

### Nauru

- P. Hambruch, *Nauru*, 2e demi-volume, Hambourg, 1915 (Hambruch mort en 1933, G. Thilenius en 1937 ; dessinatrices du musée de Hambourg, E. Weber, E. Mansfeld et E. Gottschau, nommées sans dates : œuvres anonymes publiées il y a plus de 70 ans ; PDF de Wikimedia Commons, d’après HathiTrust) : Abb. 324 a et b (poignée de ligne de pêche incisée), 325 et 326 (trous percés au bord de coupes à boire), 254, 255, 262, 143 (écope, pagaie, massue, maillet), 36 a (pendentif de nacre en poisson). Hambruch (p. 212) : l’art de Nauru est un art de surface, surtout tressé, sans sculpture figurative.
- Écartés : nattes (Abb. 40-103 et 327-335 : tressage ; motifs des nattes de grossesse propres à chaque famille), tatouage (non traditionnel selon Hambruch, p. 3), Abb. 336 (figure sans doute de Santa Cruz), 259 et armes à dents de requin (liens de cheveux humains), 216 et 218 (hameçons en os humain), 261 (copiée d’Edge-Partington), 287-323 (dessins sur papier), 260 (silhouette qui ne se ferme pas), 108 (plat que Hambruch dit « sans art »).

### Aires sans motif

- Wallis-et-Futuna : aucune source illustrée libre trouvée ; Burrows, *Ethnology of Futuna* (1936) et *Ethnology of Uvea* (1937), encore protégés.
- Mariannes : aucune source libre téléchargeable (atlas de Freycinet non trouvé en ligne).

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
  - `inverse` : `true` pour une planche imprimée en blanc sur noir ; la page est inversée avant la découpe.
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
