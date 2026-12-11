# 027 : contenu privé chiffré (Te Patutiki)

- Statut : livrée (11 décembre 2026, demande de l’utilisateur)
- Lot : hors plan

## Contexte

L’utilisateur possède le dictionnaire de Teiki Huukena, *Hamani ha’a tuhuka te patutiki* (tomes 1 et 2), un ouvrage protégé que le corpus ne reproduit pas (AGENTS.md, ADR 0003). Il veut retrouver ses 899 motifs sur tous ses appareils sans les publier. Le dépôt n’en garde qu’une version chiffrée ; un mot de passe, gardé hors du dépôt, les ajoute à « Mes motifs » sur l’appareil (ADR 0007).

## Critères d’acceptation

- [x] `public/prive/patutiki.bin` est chiffré (AES-GCM 256, clé tirée du mot de passe par PBKDF2-SHA-256, 600 000 tours, sel et vecteur tirés au hasard) ; ni le mot de passe ni le contenu en clair ne sont dans le dépôt.
- [x] Réglages, carte « Contenu privé » : champ mot de passe et bouton « Déverrouiller ». Bon mot de passe : les motifs s’ajoutent à « Mes motifs » sans toucher aux autres (même identifiant : remplacé) ; message « 899 motifs ajoutés ». Mauvais mot de passe : « Mot de passe incorrect », rien ne change.
- [x] Bouton « Retirer » : enlève les motifs de ce contenu (identifiants `perso-patutiki-`), et seulement eux, après confirmation.
- [x] Le fichier chiffré n’est téléchargé qu’au déverrouillage : absent de la liste d’installation du service worker.
- [x] Une fois ajoutés, ce sont des motifs personnels ordinaires (statut `personnel`, jamais partagés) ; leur source rappelle « Usage personnel, ne pas diffuser ».
- [x] `outils/prive/chiffrer.ts` reproduit le fichier à partir d’une sauvegarde `.motifs.json` et d’un mot de passe lu dans `MOTIFS_MOT_DE_PASSE`.

## Vérification

Tests du cœur (`src/coeur/prive.test.ts`) : aller-retour chiffrer puis déchiffrer, mauvais mot de passe refusé, fichier étranger refusé, sel et vecteur différents à chaque chiffrement, retrait limité au préfixe. À la main : déverrouillage dans l’appli lancée en local, axe-core sur Réglages.

## Hors périmètre

Comptes, partage du mot de passe, changement de mot de passe dans l’appli (on rechiffre avec l’outil). Un mot de passe facile à deviner reviendrait à publier l’ouvrage : il doit rester long et aléatoire.

## Notes de livraison

Les motifs viennent de la chaîne décrite dans la conversation du 11 décembre (découpe des tableaux, OCR Windows, vectorisation imagetracerjs) ; scripts et sauvegarde en clair restent hors du dépôt, à côté des PDF.

Vérifié le 11 décembre 2026 sur la version construite (Playwright, son coupé) : mauvais mot de passe refusé sans rien changer ; bon mot de passe, 899 motifs ajoutés à côté d’un motif personnel existant, qui reste après « Retirer » ; `sw.js` ne liste pas `prive/` ; axe-core sans violation et sans débordement à 320, 390, 820 et 1440 px, clair et sombre. Fichier chiffré : 2,3 Mo. Pas essayé sur un vrai téléphone. Le déverrouillage demande une connexion (fichier hors de l’installation) ; ensuite les motifs restent sur l’appareil.
