# 0001 : application web installable, Vite et TypeScript sans framework

- Statut : accepté (4 décembre 2026)

## Contexte

Motifs sert à l’atelier sur tablette ou téléphone et au bureau sur ordinateur ; il doit marcher hors ligne et sans compte. Les autres applis perso (Horizon, Fournée, Piscine) ont la même pile.

## Décision

Application web installable (PWA) : Vite, TypeScript strict, aucun framework d’interface, service worker produit à la construction (liste des fichiers et version), publication sur GitHub Pages par Actions. Socle shadcn des applis perso copié sans modification, police Inter auto-hébergée. Logique pure dans `src/coeur/`, testée avec Vitest ; vérifications d’interface avec Playwright et axe-core en local.

## Conséquences

- Une seule base de code pour tous les appareils ; installation depuis le navigateur.
- Pas d’accès au système de fichiers hors des sélecteurs du navigateur : la sauvegarde passe par un fichier téléchargé.
- Dépendances limitées à ce qui a un besoin concret : imagetracerjs (ADR 0004), `@fontsource-variable/inter`.
