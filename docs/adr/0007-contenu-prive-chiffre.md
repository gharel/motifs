# 0007 : contenu privé chiffré dans le dépôt public

- Statut : accepté (11 décembre 2026, demande de l’utilisateur)

## Contexte

Le dépôt est public et ses tracés sont sous CC BY 4.0. L’utilisateur veut garder dans l’appli, pour son seul usage, des motifs relevés dans un ouvrage encore protégé (Huukena, *Hamani ha’a tuhuka te patutiki*), que les règles du contenu interdisent de reproduire.

## Décision

Un tel contenu n’entre dans le dépôt que **chiffré** (`public/prive/*.bin`, AES-GCM 256, PBKDF2-SHA-256 à 600 000 tours), jamais en clair, jamais dans `src/donnees/`. Le mot de passe n’est écrit ni dans le dépôt ni dans le code. Le 11 décembre 2026, l’utilisateur a choisi un code de 8 chiffres, commun à ses dépôts protégés, à la place d’un mot de passe aléatoire de 25 caractères. Déchiffré sur l’appareil, le contenu devient des motifs personnels (statut `personnel`), soumis aux règles de « Mes motifs » : jamais envoyés ni partagés. La licence CC BY 4.0 des tracés ne s’applique pas à ces fichiers.

## Conséquences

- Le fichier chiffré est téléchargé à la demande, hors de l’installation hors ligne.
- Si le mot de passe fuit, on retire le fichier et on rechiffre avec un nouveau mot de passe (l’historique Git garde l’ancien fichier : un mot de passe divulgué ouvre aussi les anciennes versions).
- Un code de 8 chiffres résiste à l’essai à la main, mais une carte graphique en vient à bout en quelques heures avec PBKDF2 à 600 000 tours : c’est une barrière, pas un coffre. Risque accepté par l’utilisateur.
