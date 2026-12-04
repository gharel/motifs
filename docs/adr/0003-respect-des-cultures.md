# 0003 : respect des cultures et statuts d’usage

- Statut : accepté (4 décembre 2026) ; choix « tout exportable, avec avertissement » validé par l’utilisateur le même jour

## Contexte

La fiche d’inventaire du matatiki (2020) dénonce l’appropriation anonyme des motifs et l’amalgame « polynésien ». Au Vanuatu, la loi exige l’accord des détenteurs coutumiers pour reproduire un dessin traditionnel ; en Nouvelle-Calédonie, un projet de loi du pays protège les savoirs traditionnels. L’utilisateur a choisi de tout laisser exportable, avec un avertissement.

## Décision

Chaque motif porte un statut d’usage :

| Statut | Pour | Ce que l’appli fait |
|---|---|---|
| `patrimoine-vivant` | Marquises, Polynésie (motifs relevés dans un ouvrage du domaine public) | Alerte douce sur la fiche : patrimoine vivant d’un peuple, citer l’origine ; la source est imprimée en pied de gabarit |
| `accord-coutumier` | Vanuatu (loi de 2000, partie 7), motifs kanak liés à un clan ou à une chefferie quand la source le dit | Alerte sur la fiche, et avant le premier export de la session : « Au Vanuatu, reproduire ce dessin demande l’accord de ses détenteurs coutumiers… », bouton « J’ai compris » |
| `kanak` | Autres motifs kanak | Alerte douce : savoirs traditionnels, projet de loi du pays en cours, citer l’origine |
| `personnel` | Mes motifs | Aucune alerte ; rappel de citer sa source |

Règles d’écriture : jamais « tribal », jamais « inspiré de » pour un motif du corpus, jamais un sens sans source ; l’atelier signale toute frise qui mélange des aires. Les textes d’alerte sont rédigés une fois dans `src/donnees/usages.json` et relus par l’utilisateur.

## Conséquences

- Le statut fait partie du test de données (obligatoire, valeur connue).
- Si l’utilisateur ou une organisation demande le retrait d’un motif, il est retiré du corpus à la version suivante, sans discussion.
