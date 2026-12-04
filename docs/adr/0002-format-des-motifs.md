# 0002 : format des motifs

- Statut : accepté (4 décembre 2026)

## Contexte

Un motif porte un tracé vectoriel et une fiche dont chaque affirmation doit renvoyer à une source. Le format doit se valider automatiquement, se charger hors ligne et servir aussi aux motifs personnels.

## Décision

- `src/donnees/sources.json` : dictionnaire des ouvrages (`id`, auteur, titre, année, éditeur ou revue, statut juridique, adresse de la numérisation).
- Un fichier JSON par aire (`marquises.json`, `polynesie.json`, `nouvelle-caledonie.json`, `vanuatu.json`), tableau de motifs :

```json
{
  "id": "mq-handy-20-b-f",
  "nom": "pakiei",
  "autresNoms": [],
  "langue": "marquisien",
  "aire": "marquises",
  "ile": "Ua Pou",
  "type": "animal",
  "supports": ["tatouage"],
  "dires": [
    { "nature": "traduction", "texte": "crabe", "source": "handy-1922", "page": 25 }
  ],
  "releve": {
    "source": "handy-1922", "planche": "XX", "figure": "B, f", "pagePdf": 69,
    "contexte": "Jambe droite d’une femme, ancien style de Ua Pou"
  },
  "objets": [],
  "usage": "patrimoine-vivant",
  "licenceTrace": "CC BY 4.0",
  "trace": { "viewBox": "0 0 123 190", "d": "M…Z", "remplissage": "evenodd" }
}
```

- `dires[].nature` : `traduction` (traduction du nom donnée par la source) ou `rapporte` (sens rapporté par une source nommée). Aucun champ de sens libre.
- Tracé : un seul chemin SVG, règle de remplissage pair-impair, coordonnées entières dans la `viewBox` du relevé ; l’échelle réelle se décide à l’export.
- Motifs personnels : même forme, `id` préfixé `perso-`, `releve` remplacé par `sourceLibre`, stockés dans IndexedDB.

## Conséquences

- Un test de données vérifie tout le corpus à chaque construction.
- Le corpus complet est embarqué et mis en cache ; à 6 ko par tracé, 100 motifs pèsent environ 600 ko avant compression.
