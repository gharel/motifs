# Chaîne de relevé

Outils hors application qui produisent le corpus de Motifs à partir de numérisations du domaine public (ADR 0002 et 0004, spec 004). Rien ici n’est embarqué dans l’appli : seul `src/donnees/marquises.json` l’est.

## Rejouer

Prérequis : Python 3.11 ou plus avec PyMuPDF, Pillow, NumPy et SciPy ; Node 20 ou plus.

```sh
npm ci --prefix outils/releves        # une fois : imagetracerjs et pngjs (fait automatiquement si absent)
python -I outils/releves/rejouer.py   # tout : écrit src/donnees/marquises.json et controle/
```

Options :

- `--planche XX` : ne rejoue qu’une planche de l’ouvrage (chiffres romains) ; le corpus n’est pas réécrit, seules les planches de contrôle le sont.
- `--controle DOSSIER` et `--hauteur N` : écrire les planches de contrôle ailleurs, avec des vignettes plus grandes (utile pour relire un cadre).

Le script est déterministe : relancé sur le même PDF, il redonne les mêmes tracés.

## La numérisation

Willowdean C. Handy, *Tattooing in the Marquesas*, Bernice P. Bishop Museum Bulletin 1, Honolulu, 1922 (domaine public).

- Fiche : https://archive.org/details/TattooingInTheMarquesas
- PDF : https://archive.org/download/TattooingInTheMarquesas/TattooingInTheMarquesas.pdf

Le PDF est attendu dans `outils/sources/scans/handy-1922.pdf`. Ce dossier est ignoré par git : les numérisations ne sont jamais versionnées. S’il manque, `rejouer.py` le télécharge depuis l’adresse notée dans `releves.json`. Les rendus de pages (`outils/sources/scans/pages/`) et les fichiers intermédiaires (`outils/sources/scans/travail/png` et `svg`) y sont aussi rangés.

Repères dans ce PDF (pages numérotées à partir de 0) : table des traductions de noms (p. 25 imprimée) en page 30 ; « Explanation of plates » en pages 32 à 37 ; planches I à XVII en pages 38 à 54, XVIII et XIX en 57 et 58, puis planche N en page N + 49 (XX en 69, XXXVIII en 87). Les pages 55, 56 et 59 à 68 sont des doublons de planches.

## Étapes

1. `preparer.py` : rendu de la page en niveaux de gris au zoom demandé (PyMuPDF), découpe du cadre, masques blancs, rotation, binarisation (noir sous le seuil), retrait des composantes connexes de moins de `tailleMini` pixels (lettres de renvoi, poussières, bouts de motifs voisins), recadrage avec 4 px de marge.
2. `vectoriser.mjs` : imagetracerjs 1.2.6 (domaine public), deux couleurs, couche noire seule, trous rattachés à leur forme, un seul chemin en pair-impair, coordonnées entières.
3. `rejouer.py` : assemble les fiches et les tracés dans `src/donnees/marquises.json` et dessine les planches de contrôle.
4. `controle.py` : une planche par planche de l’ouvrage (`controle/planche-NN.png`), découpe à gauche, tracé à droite (re-rastérisé depuis le chemin final). Dans la découpe, ce que le nettoyage a retiré est en rouge : on doit n’y voir que des lettres et des voisins, jamais une partie du motif.

## `releves.json`

- `sources` : pour chaque ouvrage, le nom du fichier PDF et son adresse de téléchargement.
- `communs` : champs identiques pour tous les motifs de l’aire (langue, aire, supports, objets, statut d’usage, licence du tracé).
- `releves` : un objet par motif.
  - `id` : `mq-handy-<planche en chiffres>-<groupe en minuscule, ou x>-<lettre ou numéro>`.
  - `pagePdf` (à partir de 0), `zoom` (4 par défaut, 8 ou 10 pour les petits détails).
  - `cadre` : `[x0, y0, x1, y1]` en pixels du rendu à ce zoom, sur la page telle qu’imprimée.
  - `rotation` : en degrés, sens horaire (90 pour les planches imprimées à l’italienne).
  - `masques` : rectangles `[x0, y0, x1, y1]` blanchis, en pixels de la découpe avant rotation.
  - `seuil` (140 par défaut, plus haut pour les traits fins et gris), `tailleMini` (350 par défaut, plus bas quand le motif a de petits éléments, en pixels au zoom du relevé).
  - `fiche` : nom tel que Handy l’écrit (apostrophe typographique), autres noms, île (seulement si l’explication de la planche la donne), type, `dires` (traduction de la table p. 25, seulement quand l’appariement a été vérifié sur l’image de la page), planche, figure, contexte (traduction de l’explication de la planche).

## Ajouter un motif

1. Repérer l’élément et sa lettre dans l’« Explanation of plates » ; l’écarter en cas de doute sur la lettre.
2. Ajouter l’objet dans `releves.json`, rejouer la planche avec `--planche`, regarder la planche de contrôle (grande taille au besoin).
3. Corriger cadre, masques, seuil ou taille mini tant que le tracé n’est pas fidèle : aucune lettre ni morceau de voisin, rien du motif qui manque.
4. Rejouer le tout.
