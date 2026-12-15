# 020 : voir la sculpture photographiée

- Statut : validée (demande de l’utilisateur du 5 décembre 2026)
- Lot : 6

## Contexte

Les sculptures connues seulement par une photographie (flèches faîtières de l’*Atlas* Sarasin 1929, tambours…) n’entraient que par leur silhouette noire : le contour sert au gabarit, mais on ne voit pas la sculpture. La photographie de la source est dans le domaine public : on peut la montrer.

## Critères d’acceptation

- [ ] La chaîne de relevé exporte, pour un relevé photographié (option `silhouette`, ou `photo: true`), la photographie de la source détourée par la silhouette (fond transparent), en niveaux de gris, WebP, 720 px au plus sur le grand côté, dans `public/photos/<id>.webp`, cadrée exactement comme le tracé ; le corpus la référence (`photo`). Un rejeu complet supprime les photos orphelines de l’aire.
- [ ] Fiche : la sculpture s’affiche en photographie par défaut ; un choix « Sculpture | Contour » montre le tracé ; le zoom et le déplacement marchent sur les deux et gardent leur cadrage.
- [ ] Catalogue, voisins, apprendre, planches (choix) : la vignette montre la photographie.
- [ ] Atelier, gabarit, calque, profondeurs, PDF de planches : le contour, comme avant (un gabarit se découpe sur un contour).
- [ ] Fiche « Relevé » : le statut dit que la photographie est dans le domaine public et que seul le contour est sous CC BY 4.0.
- [ ] La photographie a un texte alternatif (« Photographie de … d’après Sarasin 1929 »).
- [ ] Une sculpture connue par une gravure ou un dessin (Codrington 1891, Edge-Partington 1890…) suit le même chemin ; le relevé le dit (`image` : `gravure` ou `dessin`) et la fiche écrit « Gravure de… », « Dessin de… » (ajout du 5 décembre 2026).

> Mise à jour du 15 décembre 2026 (spec 033) : les relevés en silhouette pleine sont retirés du corpus et leurs photographies avec eux.

## Vérification

Test du corpus : chaque `photo` existe dans `public/photos/` et a les proportions du tracé. Captures de la fiche (sculpture, contour, zoom) en clair et sombre, axe-core, poids des photos.

## Hors périmètre

Photographies en couleur ; photographies d’ouvrages encore protégés ; photo dans le PDF des planches.
