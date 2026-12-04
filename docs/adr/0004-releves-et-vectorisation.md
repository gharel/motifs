# 0004 : relevés et vectorisation

- Statut : accepté (4 décembre 2026)

## Contexte

Les motifs viennent de planches imprimées (numérisations du domaine public) et, pour Mes motifs, de photos prises par l’utilisateur. Il faut un tracé vectoriel fidèle, sans redessiner à la main.

## Décision

- **imagetracerjs** (1.2.6, licence Unlicense, domaine public) pour vectoriser, dans la chaîne de relevé (Node) comme dans l’appli (Mes motifs). Réglages : deux couleurs, couche noire seule, trous rattachés à leur forme, chemin unique en pair-impair.
- Préparation dans la chaîne de relevé (`outils/releves/`, Python : PyMuPDF, Pillow, NumPy, SciPy) : rendu de la page à 4× en niveaux de gris, découpe, masques, binarisation (seuil 140 par défaut), retrait des composantes de moins de 350 pixels (lettres de renvoi, poussières), marge de 4 px.
- Dans l’appli : même nettoyage en TypeScript (étiquetage des composantes connexes), sur une image ramenée à 1600 px.

Essai du 4 décembre 2026 sur la planche XX de Handy : cinq motifs fidèles au relevé ; retirer les composantes qui touchent le bord abîme les motifs coupés par un cadre trop serré, d’où l’option désactivée par défaut.

## Conséquences

- Aucune dépendance sous GPL (potrace écarté pour cette raison).
- Chaque tracé du corpus a sa planche de contrôle, relue avant d’entrer.
