# Journal des versions

## 0.3.0 : 18 décembre 2026

- **Ouverture d’une fiche toujours en haut** : après avoir fait défiler une liste, ou en passant d’un motif à un motif voisin, la fiche s’ouvre en haut, même quand l’inertie du doigt continue sur iPhone. « Retour » ramène à la liste, à la position quittée.
- **Tri par numéro** : « N° croissant » dans le catalogue (écrit dans l’adresse, `tri=num`) et dans Mes motifs.
- **Fiche précédente et suivante** : balayage du doigt vers la gauche ou la droite, flèches ← → du clavier, ou boutons à côté de « Catalogue » (avec la place dans la liste, « 12 / 340 ») ; la liste est celle d’où l’on vient, avec ses filtres et son tri. Les variantes d’une entrée se parcourent par les flèches et le glissement sur l’image. Le code commun est `src/fiches.ts` (copie de `perso/socle/fiches.ts`).

## 0.2.0 : 16 décembre 2026

Première version numérotée ; l’historique antérieur est dans git.

- **Numéro dans chaque fiche** : « Motif n° 412 », « Motif perso n° 3 », « Essence n° 7 », suivi de l’identifiant ; la recherche du catalogue accepte « 412 », « #412 » ou « perso 3 ».
- **Tracés lissés en courbes** dans tout le corpus, coins vifs et petits détails gardés.
- **Atelier** : tirage au hasard plus dense et plus cohérent, réserves « Pétroglyphes » et « Mes motifs » par aire.
- **Réglages** : bouton « Rechercher une mise à jour », sans rechargement imposé.
