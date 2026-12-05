// Affichage par lots (spec 022) : quelle tranche d’une liste ajouter ensuite.

/** Cartes par lot : de quoi remplir un écran de téléphone deux fois, un écran de bureau une fois. */
export const TAILLE_LOT = 24;

/** Tranche [début, fin[ du lot suivant, quand `affiches` éléments sur `total` sont déjà là. */
export function lotSuivant(total: number, affiches: number, taille = TAILLE_LOT): [number, number] {
  const debut = Math.min(Math.max(0, affiches), total);
  return [debut, Math.min(total, debut + Math.max(1, taille))];
}
