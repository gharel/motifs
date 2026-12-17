// Retour aux listes : on retrouve les filtres et la position de défilement quittés.
const LISTES = ["catalogue", "mes-motifs"] as const;
type Liste = (typeof LISTES)[number];
const memoire = new Map<Liste, { adresse: string; y: number }>();
/** Dernière liste quittée : la fiche y ramène, même pour un motif personnel ouvert depuis le catalogue. */
let derniere: Liste | null = null;

function liste(adresse: string): Liste | null {
  const nom = adresse.replace(/^.*?#\/?/, "").split(/[/?]/)[0] || "catalogue";
  return (LISTES as readonly string[]).includes(nom) ? (nom as Liste) : null;
}

/** À appeler quand on quitte une vue : retient l’adresse d’une liste, avec ses filtres. */
export function retenir(ancienneUrl: string): void {
  const nom = liste(ancienneUrl);
  if (!nom) return;
  derniere = nom;
  const i = ancienneUrl.indexOf("#");
  const adresse = i < 0 ? "#/catalogue" : ancienneUrl.slice(i);
  const m = memoire.get(nom);
  memoire.set(nom, { adresse, y: m?.adresse === adresse ? m.y : 0 });
}

/**
 * Le défilement est suivi en continu : au moment du changement d’adresse, le navigateur
 * a parfois déjà défilé (retour par l’historique), trop tard pour le lire.
 */
export function suivreDefilement(): void {
  history.scrollRestoration = "manual";
  addEventListener(
    "scroll",
    () => {
      const nom = liste(location.hash);
      if (nom) memoire.set(nom, { adresse: location.hash || "#/catalogue", y: scrollY });
    },
    { passive: true },
  );
}

/** Liste où revenir depuis une fiche : celle d’où l’on vient, sinon `defaut`. */
export function listeDeRetour(defaut: Liste): Liste {
  return derniere ?? defaut;
}

/** Lien de retour vers une liste, avec ses filtres. */
export function adresseRetour(nom: Liste): string {
  return memoire.get(nom)?.adresse ?? `#/${nom}`;
}

/** Défilement à rétablir en revenant sur cette adresse, ou null. */
export function defilementRetenu(adresse: string): number | null {
  const nom = liste(adresse);
  const m = nom && memoire.get(nom);
  // Seulement si l’on revient sur la même liste filtrée : sinon la grille n’est plus la même.
  return m && m.adresse === adresse ? m.y : null;
}

// ---------- Liste des fiches (précédent et suivant) ----------

const CLE_VOISINS = "motifs:voisins";

/** À appeler à chaque rendu d’une liste de motifs : retient les identifiants tels qu’ils s’affichent (filtrés, triés, un par entrée). */
export function retenirListeMotifs(liste: Liste, ids: readonly string[]): void {
  try {
    sessionStorage.setItem(CLE_VOISINS, JSON.stringify({ liste, ids }));
  } catch {
    // stockage plein ou bloqué : la fiche se rabattra sur l’ordre du catalogue
  }
}

/** Identifiants de la dernière liste affichée, ou null. */
export function listeMotifsRetenue(): { liste: Liste; ids: string[] } | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(CLE_VOISINS) ?? "null");
    return v && (LISTES as readonly string[]).includes(v.liste) && Array.isArray(v.ids) ? v : null;
  } catch {
    return null;
  }
}
