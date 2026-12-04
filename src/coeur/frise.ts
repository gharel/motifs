// Composition d’une frise (spec 005) : placement des motifs, symétries, filets, longueur exacte.
// Toutes les mesures sont en millimètres ; y vers le bas, comme en SVG.

import type { Symetrie } from "../types";
import type { Boite, Matrice } from "./chemin";

export interface MotifAPlacer {
  id: string;
  /** viewBox du tracé */
  vb: Boite;
}

export interface OptionsFrise {
  hauteur: number;
  espacement: number;
  /** Nombre de passages de la séquence entière. */
  repetitions: number;
  symetrie: Symetrie;
  filets: 0 | 1 | 2;
  epaisseurFilet: number;
  ecartFilet: number;
}

export interface Placement {
  id: string;
  index: number;
  x: number;
  y: number;
  largeur: number;
  hauteur: number;
  echelle: number;
  retourneH: boolean;
  retourneV: boolean;
  matrice: Matrice;
}

export interface Filet {
  y: number;
  epaisseur: number;
}

export interface FriseComposee {
  placements: Placement[];
  filets: Filet[];
  longueur: number;
  hauteur: number;
  /** Hauteur laissée aux motifs entre les filets. */
  hauteurUtile: number;
  marge: number;
  /** Longueur d’un passage de la séquence, espacements compris. */
  module: number;
}

export const OPTIONS_PAR_DEFAUT: OptionsFrise = {
  hauteur: 40,
  espacement: 4,
  repetitions: 4,
  symetrie: "translation",
  filets: 1,
  epaisseurFilet: 1.2,
  ecartFilet: 2,
};

/** Place-t-on ce motif retourné ? Les symétries alternées agissent sur un élément sur deux. */
export function retournements(symetrie: Symetrie, index: number): { h: boolean; v: boolean } {
  const impair = index % 2 === 1;
  return {
    h: impair && (symetrie === "miroir" || symetrie === "demi-tour"),
    v: impair && (symetrie === "retournement" || symetrie === "demi-tour"),
  };
}

export function margeFilets(o: Pick<OptionsFrise, "filets" | "epaisseurFilet" | "ecartFilet">): number {
  return o.filets ? o.filets * o.epaisseurFilet + (o.filets - 1) * o.ecartFilet + o.ecartFilet : 0;
}

/** Largeur d’un motif mis à la hauteur utile, proportions gardées. */
export function largeurA(m: MotifAPlacer, hauteurUtile: number): number {
  return (m.vb.l * hauteurUtile) / m.vb.h;
}

/**
 * Compose la frise. Chaque élément occupe sa largeur plus un espacement, partagé en deux de chaque
 * côté : la frise se raccorde à elle-même sans double espace (utile pour l’enroulement).
 */
export function composer(sequence: MotifAPlacer[], o: OptionsFrise): FriseComposee {
  const marge = margeFilets(o);
  const hauteurUtile = Math.max(1, o.hauteur - 2 * marge);
  const placements: Placement[] = [];
  let x = 0;
  const n = sequence.length ? Math.max(1, Math.round(o.repetitions)) * sequence.length : 0;
  for (let i = 0; i < n; i++) {
    const m = sequence[i % sequence.length];
    const s = hauteurUtile / m.vb.h, w = m.vb.l * s;
    const { h, v } = retournements(o.symetrie, i);
    const gauche = x + o.espacement / 2;
    const a = h ? -s : s, d = v ? -s : s;
    const e = h ? gauche + w + s * m.vb.x : gauche - s * m.vb.x;
    const f = v ? marge + hauteurUtile + s * m.vb.y : marge - s * m.vb.y;
    placements.push({ id: m.id, index: i, x: gauche, y: marge, largeur: w, hauteur: hauteurUtile, echelle: s, retourneH: h, retourneV: v, matrice: [a, 0, 0, d, e, f] });
    x += w + o.espacement;
  }
  const filets: Filet[] = [];
  for (let k = 0; k < o.filets; k++) {
    const y = k * (o.epaisseurFilet + o.ecartFilet);
    filets.push({ y, epaisseur: o.epaisseurFilet }, { y: o.hauteur - y - o.epaisseurFilet, epaisseur: o.epaisseurFilet });
  }
  const module = sequence.reduce((t, m) => t + largeurA(m, hauteurUtile) + o.espacement, 0);
  return { placements, filets, longueur: x, hauteur: o.hauteur, hauteurUtile, marge, module };
}

/**
 * Mode « longueur voulue » : nombre de passages le plus proche, puis espacement ajusté pour
 * tomber exactement sur la longueur. Rend null si la séquence seule dépasse déjà la longueur.
 */
export function pourLongueur(sequence: MotifAPlacer[], o: OptionsFrise, longueur: number): { repetitions: number; espacement: number } | null {
  if (!sequence.length || longueur <= 0) return null;
  const hu = Math.max(1, o.hauteur - 2 * margeFilets(o));
  const largeurs = sequence.reduce((t, m) => t + largeurA(m, hu), 0);
  const module = largeurs + sequence.length * o.espacement;
  let k = Math.max(1, Math.round(longueur / module));
  while (k > 1 && k * largeurs > longueur) k--;
  if (k * largeurs > longueur) return null;
  return { repetitions: k, espacement: (longueur - k * largeurs) / (k * sequence.length) };
}
