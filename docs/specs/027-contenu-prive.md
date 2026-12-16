# 027 : contenu privé chiffré (Te Patutiki)

- Statut : livrée (11 décembre 2026, demande de l’utilisateur)
- Lot : hors plan

## Contexte

L’utilisateur possède le dictionnaire de Teiki Huukena, *Hamani ha’a tuhuka te patutiki* (tomes 1 et 2), un ouvrage protégé que le corpus ne reproduit pas (AGENTS.md, ADR 0003). Il veut retrouver ses 899 motifs sur tous ses appareils sans les publier. Le dépôt n’en garde qu’une version chiffrée ; un mot de passe, gardé hors du dépôt, les ajoute à « Mes motifs » sur l’appareil (ADR 0007).

## Critères d’acceptation

- [x] `public/prive/patutiki.bin` est chiffré (AES-GCM 256, clé tirée du mot de passe par PBKDF2-SHA-256, 600 000 tours, sel et vecteur tirés au hasard) ; ni le mot de passe ni le contenu en clair ne sont dans le dépôt.
- [x] Réglages, carte « Contenu privé » : champ mot de passe et bouton « Déverrouiller ». Bon mot de passe : les motifs s’ajoutent à « Mes motifs » sans toucher aux autres (même identifiant : remplacé ; motif privé absent du paquet : retiré, depuis le 16 décembre 2026) ; message « 899 motifs ajoutés ». Mauvais mot de passe : « Mot de passe incorrect », rien ne change.
- [x] Bouton « Retirer » : enlève les motifs de ce contenu (identifiants `perso-patutiki-`), et seulement eux, après confirmation.
- [x] Le fichier chiffré n’est téléchargé qu’au déverrouillage : absent de la liste d’installation du service worker.
- [x] Une fois ajoutés, ce sont des motifs personnels ordinaires (statut `personnel`, jamais partagés) ; leur source rappelle « Usage personnel, ne pas diffuser ».
- [x] `outils/prive/chiffrer.ts` reproduit le fichier à partir d’une sauvegarde `.motifs.json` et d’un mot de passe lu dans `MOTIFS_MOT_DE_PASSE`.

## Vérification

Tests du cœur (`src/coeur/prive.test.ts`) : aller-retour chiffrer puis déchiffrer, mauvais mot de passe refusé, fichier étranger refusé, sel et vecteur différents à chaque chiffrement, retrait limité au préfixe. À la main : déverrouillage dans l’appli lancée en local, axe-core sur Réglages.

## Hors périmètre

Comptes, partage du mot de passe, changement de mot de passe dans l’appli (on rechiffre avec l’outil). Mot de passe : code de 8 chiffres choisi par l’utilisateur (ADR 0007).

## Notes de livraison

14 décembre 2026 : le même fichier porte aussi, à la demande de l’utilisateur, ses relevés personnels (carnets de croquis, dessins de Raymond, casse-têtes, tatouages et sculptures photographiés : 479 motifs, préfixes listés dans `src/coeur/prive.ts`), repris à pleine résolution pour garder le trait fin. Les 222 sculptures gardent aussi leur photo en couleur, détourée sans l’ombre portée ; les 58 croquis au crayon, leur dessin en niveaux de gris sans quadrillage (onglet « Dessin ») ; les 16 tatouages, leur photo (onglet « Photo ») ; tous les tracés sont vectorisés lissés (`vectoriser.mjs --echelle`) (champ `photo` de la spec 020, en data URL WebP puisque rien ne peut être en clair dans `public/`). Un seul mot de passe débloque le tout.

Les motifs viennent de la chaîne décrite dans la conversation du 11 décembre (découpe des tableaux, OCR Windows, vectorisation imagetracerjs) ; scripts et sauvegarde en clair restent hors du dépôt, à côté des PDF.

Vérifié le 11 décembre 2026 sur la version construite (Playwright, son coupé) : mauvais mot de passe refusé sans rien changer ; bon mot de passe, 899 motifs ajoutés à côté d’un motif personnel existant, qui reste après « Retirer » ; `sw.js` ne liste pas `prive/` ; axe-core sans violation et sans débordement à 320, 390, 820 et 1440 px, clair et sombre. Fichier chiffré : 2,3 Mo. Pas essayé sur un vrai téléphone. Le déverrouillage demande une connexion (fichier hors de l’installation) ; ensuite les motifs restent sur l’appareil.

Ajout du 13 décembre 2026 : le même fichier chiffré porte aussi 74 pétroglyphes de Nouvelle-Calédonie redessinés d’un ouvrage protégé (Sand et Monnin, Valcamonica Symposium 2007, fig. 1, tableau typologique des catégories 1 à 20, sans les cupules ni les scriptomorphes ; fig. 3, colonne Nouvelle-Calédonie), identifiants `perso-petro-sm2007-…`. Un seul mot de passe ; « Retirer » ôte les deux préfixes (`estPrive`) ; les motifs de référence d’une même catégorie font une entrée, et le filtre de source les range sous « Pétroglyphes (ouvrages protégés) ». Les autres documents trouvés (Archambault 1901 et 1902, Bonnemère 1895, Coutil 1912, brochure de la province Nord, photos du musée de Nouvelle-Calédonie) n’ont que du texte ou des photos de roches, sans tracé exploitable. Les dessins au trait libres d’Archambault 1908 sont entrés au corpus (15 motifs). Vérifié dans Chromium : 973 motifs déverrouillés, 31 entrées sous la nouvelle source.

Bambous gravés (13 décembre 2026) : 4 déroulés de Lobsiger-Dellenbach 1951 (*Journal de la Société des Océanistes* 7, fig. 3 à 6), préfixe `perso-bambou-`, source « Bambous gravés (ouvrages protégés) » dans Mes motifs ; fig. 1 et 2 écartées (scène érotique). Fichier chiffré : 977 motifs, 2,6 Mo.

Boucle de traitement (16 décembre 2026) : `outils/prive/boucle.ps1`, lancée dans un onglet de terminal, demande le mot de passe une fois et le garde en mémoire, sans rien écrire sur le disque. Elle exécute les fichiers `.ts` déposés dans `.prive-travaux/` (ignoré par git) : `export default async (contenu) => contenu` pour modifier, ne rien rendre pour seulement lire. Chaque traitement tourne dans un processus à part (`executer.ts`) qui reçoit les motifs, pas le mot de passe. Le paquet n’est remplacé qu’après contrôle (préfixes privés, usage personnel, identifiants uniques, aucun motif perdu sauf `export const retraits = true`) et relecture. Traitements et journaux sont rangés dans `.prive-travaux/faits/`. Essayée avec un faux paquet de 100 motifs : mauvais mot de passe, lecture, ajout, perte de motif, identifiant public, plantage et arrêt brutal.
