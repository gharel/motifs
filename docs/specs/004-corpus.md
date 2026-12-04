# 004 : corpus et chaîne de relevé

- Statut : validée (4 décembre 2026)
- Lot : 1 (Marquises), 5 (autres aires)

## Contexte

La valeur de Motifs tient à la qualité et à la traçabilité de ses relevés. La chaîne doit être reproductible et vérifiable à l’œil.

## Critères d’acceptation

- [ ] `outils/releves/` : un fichier par aire (`aires/<aire>.json`) décrit chaque relevé (source, page du PDF, cadre de découpe, masques, seuil) ; un script le rejoue de bout en bout et produit le tracé et une planche de contrôle (relevé et tracé côte à côte).
- [ ] Les numérisations ne sont jamais versionnées (`outils/sources/scans/` ignoré) ; le script les télécharge depuis l’adresse notée dans `sources.json`.
- [ ] Chaque motif du corpus a : identifiant stable, nom tel que la source l’écrit (orthographe d’origine) et graphie actuelle si connue, aire, île si la source la donne, type, supports, relevé complet, statut d’usage, licence du tracé.
- [ ] Traductions de noms marquisiens reprises de Handy 1922 p. 25 seulement quand l’appariement nom-traduction est vérifié sur la page (le texte reconnu par OCR sépare les deux colonnes).
- [ ] Marquises : 40 motifs au moins pour le lot 1 ; autres aires au lot 5 selon les sources (`docs/PLAN.md` § 7).
- [ ] Test de données : champs obligatoires, références existantes, identifiants uniques, chemins SVG valides, aucun sens sans source.

## Vérification

Planches de contrôle relues avant chaque ajout ; test de données dans Vitest.

## Hors périmètre

Relevés faits d’après des ouvrages encore protégés (Ottino-Garanger, Huukena) : cités dans Repères, pas reproduits.
