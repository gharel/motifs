# 001 : fondations

- Statut : validée (4 décembre 2026)
- Lot : 1

## Contexte

La coque commune : application installable, hors ligne, socle shadcn des applis perso, thème clair et sombre, cinq onglets, stockage local et sauvegarde. Tout le reste s’y branche.

## Critères d’acceptation

- [ ] Barre du haut de 56 px (icône, « Motifs », Installer, Réglages, thème) ; barre latérale dès 900 px, cinq onglets en bas sur téléphone (Catalogue, Atelier, Carnet, Mes motifs, Repères), zones sûres respectées.
- [ ] Navigation par adresse (`#/catalogue`, `#/motif/<id>`, `#/atelier`…) : le bouton Retour du navigateur et un lien partagé ouvrent le bon écran.
- [ ] Thème commun aux outils (`skazy-outils:theme`, trois états, `darkreader-lock`).
- [ ] Après un premier chargement, l’appli s’ouvre et fonctionne sans réseau, corpus compris ; une nouvelle version s’annonce par un bandeau « Mettre à jour ».
- [ ] Données de l’utilisateur dans IndexedDB (base `motifs`) ; Réglages, « Sauvegarder » produit un fichier `.motifs.json` (`format: 1`, photos incluses) ; « Restaurer » refuse un fichier invalide sans rien écraser et dit pourquoi.
- [ ] Pied : « Vos données restent sur cet appareil. »

## Vérification

Vitest : format de sauvegarde (aller-retour, fichier invalide, version inconnue). Playwright : navigation, retour arrière, hors ligne après chargement, 320, 390, 820 et 1440 px en clair et en sombre, axe-core sans violation.

## Hors périmètre

Synchronisation entre appareils, comptes.
