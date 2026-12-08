# 026 : sources d’avant 1916, recherche et rétention élargies

- Statut : livrée le 8 décembre 2026 (demande de l’utilisateur du 8 décembre 2026 : « complète les éléments avec plus de motifs et de sculptures, surtout ceux de la NC, des Marquises et de la Polynésie française, étends les critères de recherche et les critères de rétention, utilise si livre écrit avant 1916, l’auteur est mort, plus de 110 ans »)
- Lot : 7

## Contexte

Beaucoup d’ouvrages anciens ont été écartés parce qu’on ne trouvait pas la date de mort d’un graveur, d’un lithographe ou d’un photographe (Lambert 1900, Schmeltz et Krause 1881, Krämer 1902, Thomson 1908, Williams 1858, Ratzel 1886…). Pour un livre publié il y a plus de 110 ans, tous ses contributeurs sont presque toujours morts depuis plus de 70 ans : l’utilisateur accepte ce risque, très faible. La Nouvelle-Calédonie, les Marquises et la Polynésie française, les plus proches de son atelier, passent en premier.

## Critères d’acceptation

### Rétention

- [ ] **Règle des 110 ans** : un ouvrage publié avant 1916 est retenu sans enquête sur les dates de ses illustrateurs, graveurs, lithographes ou photographes. `sources.json` le dit dans `statut` (« Domaine public (publié en AAAA, plus de 110 ans) »), avec la date de mort de l’auteur quand elle est connue. Les ouvrages publiés à partir de 1916 gardent la règle d’avant (auteur et contributeurs morts depuis plus de 70 ans, ou publication américaine d’avant 1931).
- [ ] Les ouvrages écartés seulement pour une date de contributeur (README de la chaîne de relevé) sont rouverts quand ils sont d’avant 1916.
- [ ] **Gravures ombrées** : une gravure ou une lithographie ombrée d’un objet seul, dont le contour se détache du fond, entre en silhouette avec l’image de la gravure (`"image": "gravure"`, spec 020), comme la fig. 33 de Codrington. Restent écartées les gravures où plusieurs objets se chevauchent.
- [ ] Inchangé : aucun motif sans relevé source, aucun sens inventé, île seulement si la source la donne, une aire par motif. Exclus comme avant : moko, restes humains, rongorongo, objets dits secrets, corps tatoués entiers, scènes sexuelles. Le statut d’usage suit l’aire (ADR 0003).

### Recherche

- [ ] Fonds consultés : Internet Archive, Gallica et Persée, Biodiversity Heritage Library, HathiTrust (vue complète), e-rara, Bayerische Staatsbibliothek (MDZ), Google Books, Wikimedia Commons, bibliothèques numériques des musées.
- [ ] Langues : français, anglais, allemand, néerlandais.
- [ ] Genres : récits et atlas de voyages (XVIIIe et XIXe siècles), revues savantes (*Revue d’ethnographie*, *L’Anthropologie*, *Bulletins de la Société d’anthropologie de Paris*, *Internationales Archiv für Ethnographie*, *Globus*, *Zeitschrift für Ethnologie*, *JAI*, *Journal of the Polynesian Society*), catalogues de musées et de ventes, albums de planches (Edge-Partington, séries 2 et 3).
- [ ] Chaque ouvrage examiné est noté dans `outils/releves/README.md`, retenu ou écarté avec la raison.

### Corpus

- [ ] Des motifs et des sculptures nouveaux en Nouvelle-Calédonie, aux Marquises et en Polynésie française, relevés par la chaîne habituelle et relus sur les planches de contrôle.

## Vérification

Test du corpus (champs, sources, statut, photos). Planches de contrôle relues une à une. axe-core et débordement à 320, 390, 820 et 1440 px, clair et sombre, sur des fiches nouvelles.

## Hors périmètre

Ouvrages publiés à partir de 1916 dont un contributeur a une date de mort inconnue : règle d’avant. Les autres aires ne sont complétées que si une source trouvée en chemin les sert aussi.

## Notes de livraison
- 141 motifs de plus (1 003 → 1 144) : Nouvelle-Calédonie 126 → 169 (Lambert 1900, Sarasin 1917 et Atlas 1929, Edge-Partington), Marquises 269 → 345 (von den Steinen I et II sur les scans plus fins de la Bodleian, Porter 1815), Polynésie française 63 → 85 (Hall 1921, Ellis 1829, Aitken, Edge-Partington). Détail des ouvrages retenus et écartés dans `outils/releves/README.md`.
- Retiré : `nc-sarasin1929-64-8` (bambou gravé dont la photo montre des scènes sexuelles, exclues par principe).
- Essences : gaïac, chêne gomme et bois noir (*Albizia lebbeck*, seule identification sourcée) ajoutés, bois de fer complété ; Vitex sans fiche faute de source donnant un nom vernaculaire ou un usage.
- Non trouvés : Edge-Partington séries 2 et 3, Labillardière, Moerenhout, Dumont d’Urville, Greiner 1923 (numérisations libres). Non vérifié : téléphone réel, impression, axe-core sur les fiches nouvelles.

