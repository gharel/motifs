// Fiche précédente et suivante : la liste (filtrée et triée) d’où l’on vient, retenue à chaque rendu de liste.

export interface Voisinage {
  /** Position dans la liste, à partir de 0. */
  rang: number;
  total: number;
  precedent: string | null;
  suivant: string | null;
}

/**
 * Place de `id` dans `ids`. Une liste regroupée ne garde qu’un identifiant par entrée : une variante absente de la
 * liste est cherchée par la clé de son entrée (`cle`). Renvoie null si le motif n’est pas dans la liste.
 */
export function voisinage(ids: readonly string[], id: string, cle: (id: string) => string = (x) => x): Voisinage | null {
  let rang = ids.indexOf(id);
  if (rang < 0) {
    const k = cle(id);
    rang = ids.findIndex((x) => cle(x) === k);
  }
  if (rang < 0) return null;
  return { rang, total: ids.length, precedent: ids[rang - 1] ?? null, suivant: ids[rang + 1] ?? null };
}
