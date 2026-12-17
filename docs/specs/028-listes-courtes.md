# 028 : listes plus courtes et filtres de Mes motifs

- Statut : livrée (11 décembre 2026, « tout sauf les pages numérotées »)
- Lot : hors plan

## Contexte

Avec les 899 motifs du contenu privé (spec 027), Mes motifs affiche tout d’un coup, sans filtre, et le catalogue mêle 2 043 motifs. Un dessin du dictionnaire de Huukena est souvent une variante d’une même entrée (« Manu (1) » à « Manu (5) »).

## Critères d’acceptation

- [x] **Entrées regroupées** : les variantes d’une même entrée (`perso-patutiki-tT-pPPP-rR-dN`, même tome, page et case) ne font qu’une carte, au nom sans numéro, avec « N variantes » ; dans le catalogue et dans Mes motifs. Les autres motifs ne sont pas regroupés. Une recherche qui ne trouve qu’une variante montre la carte de l’entrée par cette variante.
- [x] **Fiche** d’une variante : carrousel sur l’image (flèches, « Variante 2 / 5 », glissement d’un doigt sur l’image ; depuis la 0.3.0, les touches ← → passent au motif précédent ou suivant de la liste, voir la note du 18 décembre), sans allonger l’historique.
- [x] **Mode édition** dans Mes motifs : Modifier, Dupliquer et Supprimer n’apparaissent sous les cartes qu’après « Modifier la liste » ; badge « Mon motif » caché dans cette liste ; compteur détaché des filtres.
- [x] **Mes motifs par lots de 24**, comme le catalogue (spec 022).
- [x] **Filtres de Mes motifs**, dans l’adresse (`#/mes-motifs?q=…`) : recherche (nom, autres noms, note, sans accents), source (Te Patutiki tome 1, tome 2, mes relevés), lettre initiale, sujet, aire, tri (récents, nom, ordre du livre). « Effacer les filtres » quand un filtre est actif ; message quand rien ne correspond.
- [x] **Vignettes compactes** : une bascule (bouton à `aria-pressed`) dans le catalogue et dans Mes motifs, mémorisée sur l’appareil, qui resserre la grille (nom seul).
- [x] **Catalogue** : le choix de bibliothèque (toutes, publique, mes motifs) est mémorisé sur l’appareil quand l’adresse n’en donne pas.
- [x] Carte d’un motif personnel : le premier autre nom (nom français) sous le nom.

## Vérification

Tests du cœur (`src/coeur/entrees.test.ts`) : clé d’entrée, nom sans numéro, regroupement dans l’ordre, filtres et tris. À la main : 320, 390, 820 et 1440 px, clair et sombre, axe-core, aucun débordement.

## Hors périmètre

Pages numérotées (refusées par l’utilisateur). 

## Notes de livraison

Vérifié sur la version construite (Playwright, son coupé) avec les 899 motifs privés : Mes motifs passe de 899 cartes à 353 entrées, affichées par 24 ; « raie » trouve 3 entrées (10 motifs) ; tome 2 + lettre M + ordre du livre écrits dans l’adresse ; vignettes compactes : page divisée par 1,6 environ ; catalogue 1 497 entrées pour 2 043 motifs. axe-core sans violation et aucun débordement à 320, 390, 820 et 1440 px, clair et sombre (Mes motifs, catalogue, fiche à variantes). En vignettes compactes, les boutons Modifier, Dupliquer et Supprimer de Mes motifs sont cachés (Modifier reste sur la fiche). Pas essayé sur un vrai téléphone.

Retour du 11 décembre (capture iPhone) : carrousel à la place de la carte des variantes, mode édition, espace sous les filtres. Vérifié sur iPhone 13 simulé (WebKit) : actions cachées puis 24 visibles en édition, flèche et glissement passent d’une variante à l’autre.

Ajout du 11 décembre : le **corpus** est regroupé aussi, par aire et nom (sans accents, signes ni espaces, toutes sources confondues : Kea de Handy et de von den Steinen ensemble ; « Mata hoata » avec « matahoata ») ; jamais entre deux aires ; titres descriptifs identiques regroupés de même. Catalogue : 835 entrées pour 1 144 motifs (sans le contenu privé) ; « kaake » : 18 variantes en une carte, carrousel sur la fiche.

Ajout du 11 décembre (suite) : les variantes défilent dès la galerie (catalogue et Mes motifs) par glissement (flèches retirées des cartes le 12 décembre, elles gênaient ; elles restent sur la fiche) : horizontal d’un doigt, toucher ouvre la fiche de la variante affichée. Vignettes compactes par défaut sous 640 px tant que l’utilisateur n’a pas choisi. Vérifié par de vrais évènements tactiles (Chromium, Pixel 7) : glisser puis toucher ouvre la variante 2 ; axe-core sans violation à 320, 390, 820 et 1440 px.

Changement du 18 décembre 2026 (0.3.0) : les touches ← → et le balayage horizontal hors de l’image passent désormais au motif précédent ou suivant de la liste filtrée et triée (code commun `src/fiches.ts`). Les variantes restent accessibles par les flèches du carrousel et le glissement sur l’image, qui porte `data-sans-balayage`.
