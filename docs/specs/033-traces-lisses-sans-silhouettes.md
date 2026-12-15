# 033 : tracés lissés, sans silhouettes

- Statut : livrée (15 décembre 2026)
- Lot : 7

## Contexte

Agrandis, certains tracés montrent les marches d’escalier du vectoriseur (petits côtés horizontaux et verticaux à angle droit, pixel par pixel), surtout ceux de von den Steinen, de Hiroa (Samoa) et d’Edge-Partington. Les objets connus par un dessin ou une photographie entraient aussi par leur **silhouette pleine** (spec 020) : une tache noire sans le détail sculpté, inutilisable pour une frise ou un tatouage. L’utilisateur demande de vérifier tous les motifs, livres compris, d’éviter la pixellisation (lisser, retirer des points, simplifier) et de supprimer les silhouettes.

## Critères d’acceptation

- [x] `src/coeur/lissage.ts` repère les tracés pixellisés (au moins 1 % de sommets en marche d’escalier) et les lisse : contour rééchantillonné, moyenne gaussienne à l’échelle du pixel source, atténuée aux vrais coins (la direction tourne franchement sur trois pixels), puis Douglas-Peucker à 0,3 pixel. Un tracé sans marches est rendu tel quel.
- [x] Corpus public : 88 tracés lissés sur 709 ; leur poids passe de 2,59 à 1,99 Mo. `rejouer.py` lisse chaque aire après l’avoir écrite (`outils/releves/lisser.ts`).
- [x] Second passage (demande du 15 décembre 2026 : « encore du lissage, retrait de points et simplification pour éviter les imperfections ») : tous les tracés passent au lissage (`LISSAGE_CORPUS` : écart-type 1,3 pixel source, simplification à 0,35 pixel, poussières de moins de 2,5 pixels retirées), gardé seulement s’il allège le tracé quand il n’y a pas de marches ; coordonnées entières réécrites en relatif. 518 tracés sur 709 ; corpus de 6,73 à 3,89 Mo. Les vrais coins (plus de 70° sur un pixel et demi) restent nets.
- [x] Les 476 relevés en silhouette pleine (option `silhouette`) sont retirés des fichiers d’aire, du corpus et de `public/photos/`. Les Îles Cook, la Nouvelle-Zélande, Tokelau et Tuvalu, qui n’avaient que des silhouettes, restent des aires connues (carte, contenu privé) sans motif public.
- [x] Contenu privé (livres protégés et relevés personnels) : même lissage, silhouettes retirées, rechiffré avec le mot de passe de l’utilisateur.

## Vérification

Tests du lissage (disque pixellisé lissé sans perdre sa taille, carré qui garde ses coins, tracé courbe inchangé), test du corpus, planches avant/après de tous les tracés lissés relues à l’œil.

## Hors périmètre

Ne plus produire de silhouettes : l’option `silhouette` de la chaîne reste pour mémoire, mais aucun relevé ne l’utilise plus.
