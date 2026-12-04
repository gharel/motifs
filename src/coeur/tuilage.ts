// Découpage d’un dessin à l’échelle en feuilles imprimables (spec 007). Mesures en millimètres.

export type Format = "a4" | "a3" | "lettre";
export type Orientation = "portrait" | "paysage";

export const FORMATS: Record<Format, { nom: string; l: number; h: number }> = {
  a4: { nom: "A4", l: 210, h: 297 },
  a3: { nom: "A3", l: 297, h: 420 },
  lettre: { nom: "Lettre", l: 215.9, h: 279.4 },
};

/** Marges de chaque feuille : les côtés, et en bas la bande du pied (règle de 50 mm et source). */
export const MARGE = 10;
export const BANDE_PIED = 22;

export interface Feuille {
  ligne: number;
  colonne: number;
  /** Coin haut gauche de la fenêtre dans le repère du dessin. */
  x: number;
  y: number;
}

export interface Tuilage {
  page: { l: number; h: number };
  /** Fenêtre de dessin d’une feuille (zone imprimée hors pied). */
  fenetre: { x: number; y: number; l: number; h: number };
  recouvrement: number;
  colonnes: number;
  lignes: number;
  feuilles: Feuille[];
  /** Décalage qui centre le dessin dans la surface couverte. */
  decalage: { x: number; y: number };
  couvert: { l: number; h: number };
}

export function dimensionsPage(format: Format, orientation: Orientation): { l: number; h: number } {
  const f = FORMATS[format];
  return orientation === "paysage" ? { l: f.h, h: f.l } : { l: f.l, h: f.h };
}

export function tuiler(largeur: number, hauteur: number, format: Format, orientation: Orientation, recouvrement: number): Tuilage {
  const page = dimensionsPage(format, orientation);
  const fenetre = { x: MARGE, y: MARGE, l: page.l - 2 * MARGE, h: page.h - MARGE - BANDE_PIED };
  const r = Math.max(0, Math.min(recouvrement, Math.min(fenetre.l, fenetre.h) / 2));
  const pasX = fenetre.l - r, pasY = fenetre.h - r;
  const colonnes = Math.max(1, Math.ceil((largeur - r) / pasX - 1e-9));
  const lignes = Math.max(1, Math.ceil((hauteur - r) / pasY - 1e-9));
  const couvert = { l: colonnes * pasX + r, h: lignes * pasY + r };
  const feuilles: Feuille[] = [];
  for (let j = 0; j < lignes; j++) for (let i = 0; i < colonnes; i++) feuilles.push({ ligne: j + 1, colonne: i + 1, x: i * pasX, y: j * pasY });
  return { page, fenetre, recouvrement: r, colonnes, lignes, feuilles, decalage: { x: (couvert.l - largeur) / 2, y: (couvert.h - hauteur) / 2 }, couvert };
}

/** Meilleure orientation : celle qui demande le moins de feuilles (portrait en cas d’égalité). */
export function meilleureOrientation(largeur: number, hauteur: number, format: Format, recouvrement: number): Orientation {
  const p = tuiler(largeur, hauteur, format, "portrait", recouvrement).feuilles.length;
  const l = tuiler(largeur, hauteur, format, "paysage", recouvrement).feuilles.length;
  return l < p ? "paysage" : "portrait";
}
