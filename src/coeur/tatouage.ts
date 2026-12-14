// Pièce de tatouage (spec 032) : zone du corps, déroulé, bandes qui font le tour, panneaux.
// Mesures en millimètres ; le déroulé est un rectangle (x autour du membre, y de haut en bas)
// que le gabarit projette ensuite sur le développé du tronc de cône.

import type { Symetrie } from "../types";
import type { Boite, Matrice } from "./chemin";
import { cone, cylindre, type Secteur } from "./enroulement";
import { composer, largeurA, margeFilets, pourLongueur, type FriseComposee, type MotifAPlacer, type OptionsFrise } from "./frise";

export type ZoneCorps = "avant-bras" | "bras" | "mollet" | "cuisse" | "epaule" | "dos" | "poitrine";

/** Termes français seulement : aucun nom de zone n’est inventé dans une langue du Pacifique. */
export const ZONES: Record<ZoneCorps, { nom: string; membre: boolean; defaut: Partial<PieceTatouage> }> = {
  "avant-bras": { nom: "Avant-bras", membre: true, defaut: { tourHaut: 270, tourBas: 170, longueur: 240 } },
  bras: { nom: "Bras", membre: true, defaut: { tourHaut: 310, tourBas: 260, longueur: 250 } },
  mollet: { nom: "Mollet", membre: true, defaut: { tourHaut: 360, tourBas: 230, longueur: 300 } },
  cuisse: { nom: "Cuisse", membre: true, defaut: { tourHaut: 540, tourBas: 400, longueur: 300 } },
  epaule: { nom: "Épaule", membre: false, defaut: { largeur: 200, hauteur: 180 } },
  dos: { nom: "Dos", membre: false, defaut: { largeur: 380, hauteur: 450 } },
  poitrine: { nom: "Poitrine", membre: false, defaut: { largeur: 360, hauteur: 220 } },
};

export interface Bande {
  id: string;
  y: number;
  hauteur: number;
  sequence: string[];
  espacement: number;
  symetrie: Symetrie;
  filets: 0 | 1 | 2;
  epaisseurFilet: number;
  ecartFilet: number;
}

export type Rotation = 0 | 90 | 180 | 270;

export interface Panneau {
  id: string;
  x: number;
  y: number;
  largeur: number;
  hauteur: number;
  motif: string | null;
  miroir: boolean;
  rotation: Rotation;
  /** 1 : motif seul ; n ≥ 2 : pavage de n colonnes. */
  pavage: number;
  /** Autres motifs du pavage, alternés avec le premier (en damier avec deux motifs). */
  autres?: string[];
  /** Une case sur deux (en damier) en miroir, retournée ou en demi-tour. */
  alterne?: Symetrie;
  /** Filet d’encadrement, en mm (0 : aucun). */
  bordure?: number;
}

export const MAX_PANNEAU = 4;

export interface PieceTatouage {
  zone: ZoneCorps;
  /** Membre : tours mesurés au mètre ruban (haut = côté du corps) et longueur le long de la peau. */
  tourHaut: number;
  tourBas: number;
  longueur: number;
  /** Zone plane (épaule, dos, poitrine). */
  largeur: number;
  hauteur: number;
  bandes: Bande[];
  panneaux: Panneau[];
}

export const PIECE_VIDE: PieceTatouage = {
  zone: "avant-bras",
  tourHaut: 270,
  tourBas: 170,
  longueur: 240,
  largeur: 200,
  hauteur: 180,
  bandes: [],
  panneaux: [],
};

export const MAX_BANDE = 6;

export const estMembre = (p: Pick<PieceTatouage, "zone">): boolean => ZONES[p.zone]?.membre ?? true;

/** Taille du déroulé : tour moyen × longueur pour un membre, largeur × hauteur pour une zone plane. */
export function dimensions(p: PieceTatouage): { l: number; h: number } {
  return estMembre(p) ? { l: (p.tourHaut + p.tourBas) / 2, h: p.longueur } : { l: p.largeur, h: p.hauteur };
}

/**
 * Développé du membre : tronc de cône dont les diamètres sont tour / π. La longueur est mesurée
 * le long de la peau (génératrice) ; la hauteur le long de l’axe en découle.
 */
export function secteurMembre(p: PieceTatouage): Secteur {
  const dH = p.tourHaut / Math.PI, dB = p.tourBas / Math.PI;
  const demiEcart = Math.abs(dB - dH) / 2;
  const axe = Math.sqrt(Math.max(1e-6, p.longueur ** 2 - demiEcart ** 2));
  return cone(dH, dB, axe);
}

export function optionsBande(b: Bande): OptionsFrise {
  return { hauteur: b.hauteur, espacement: b.espacement, repetitions: 1, symetrie: b.symetrie, filets: b.filets, epaisseurFilet: b.epaisseurFilet, ecartFilet: b.ecartFilet };
}

/**
 * Compose une bande sur toute la largeur du déroulé. Autour d’un membre, elle tombe juste à la
 * jointure (passages entiers, nombre pair d’éléments si la symétrie alterne) ; sur une zone plane,
 * elle remplit la largeur. Rend null si la bande est vide ou trop étroite.
 */
export function composerBande(seq: MotifAPlacer[], b: Bande, largeur: number, membre: boolean): { c: FriseComposee; repetitions: number; espacement: number } | null {
  if (!seq.length || largeur <= 0 || b.hauteur <= 0) return null;
  const o = optionsBande(b);
  let rep: { repetitions: number; espacement: number } | null;
  if (membre) {
    const hu = Math.max(1, o.hauteur - 2 * margeFilets(o));
    const largeurs = seq.reduce((t, m) => t + largeurA(m, hu), 0);
    const r = cylindre(largeur / Math.PI, largeurs, o.espacement, seq.length, o.symetrie !== "translation");
    rep = r.repetitions * largeurs <= largeur + 1e-6 ? { repetitions: r.repetitions, espacement: r.espacement } : null;
  } else rep = pourLongueur(seq, o, largeur);
  if (!rep) return null;
  const c = composer(seq, { ...o, ...rep });
  return { c, ...rep };
}

const multiplier = (a: Matrice, b: Matrice): Matrice => [
  a[0] * b[0] + a[2] * b[1],
  a[1] * b[0] + a[3] * b[1],
  a[0] * b[2] + a[2] * b[3],
  a[1] * b[2] + a[3] * b[3],
  a[0] * b[4] + a[2] * b[5] + a[4],
  a[1] * b[4] + a[3] * b[5] + a[5],
];

type CadrePanneau = Pick<Panneau, "x" | "y" | "largeur" | "hauteur" | "miroir" | "rotation" | "pavage"> & Partial<Pick<Panneau, "alterne" | "bordure">>;

/** Écart entre le filet d’encadrement et les motifs. */
export const retraitBordure = (p: Partial<Pick<Panneau, "bordure">>): number => (p.bordure && p.bordure > 0 ? p.bordure * 2.5 : 0);

/**
 * Motifs d’un panneau : un motif seul mis à la taille du panneau (proportions gardées), ou un pavage
 * de n colonnes et d’autant de rangées qu’il en tient, les motifs alternés en damier et, une case sur
 * deux, en miroir, retournés ou en demi-tour. Miroir horizontal puis rotation. Rend l’indice du motif
 * de chaque case et sa matrice.
 */
export function placerPanneauMotifs(vbs: Boite[], p: CadrePanneau): { i: number; matrice: Matrice }[] {
  const r = retraitBordure(p);
  const zone = { x: p.x + r, y: p.y + r, l: p.largeur - 2 * r, h: p.hauteur - 2 * r };
  if (!vbs.length || vbs.some((vb) => !(vb.l > 0 && vb.h > 0)) || !(zone.l > 0 && zone.h > 0)) return [];
  const tourne = p.rotation === 90 || p.rotation === 270;
  const ref = vbs[0];
  const ml0 = tourne ? ref.h : ref.l, mh0 = tourne ? ref.l : ref.h;
  const cols = Math.max(1, Math.round(p.pavage));
  const cl = zone.l / cols;
  const rangs = cols === 1 ? 1 : Math.max(1, Math.floor(zone.h / ((cl * mh0) / ml0)));
  const ch = zone.h / rangs;
  const marge = cols === 1 ? 1 : 0.94;
  const a = (p.rotation * Math.PI) / 180;
  const cos = Math.round(Math.cos(a)), sin = Math.round(Math.sin(a));
  const rot: Matrice = [cos, sin, -sin, cos, 0, 0];
  const sortie: { i: number; matrice: Matrice }[] = [];
  for (let j = 0; j < rangs; j++)
    for (let k = 0; k < cols; k++) {
      const i = (j + k) % vbs.length;
      const vb = vbs[i];
      const ml = tourne ? vb.h : vb.l, mh = tourne ? vb.l : vb.h;
      const s = Math.min(cl / ml, ch / mh) * marge;
      const impair = (j + k) % 2 === 1 && cols > 1;
      const alt = impair ? p.alterne : undefined;
      const h = p.miroir !== (alt === "miroir" || alt === "demi-tour");
      const v = alt === "retournement" || alt === "demi-tour";
      const centrer: Matrice = [1, 0, 0, 1, -(vb.x + vb.l / 2), -(vb.y + vb.h / 2)];
      const base = multiplier([s, 0, 0, s, 0, 0], multiplier(rot, multiplier([h ? -1 : 1, 0, 0, v ? -1 : 1, 0, 0], centrer)));
      sortie.push({ i, matrice: multiplier([1, 0, 0, 1, zone.x + cl * (k + 0.5), zone.y + ch * (j + 0.5)], base) });
    }
  return sortie;
}

/** Un seul motif (voir placerPanneauMotifs). */
export function placerPanneau(vb: Boite, p: CadrePanneau): Matrice[] {
  return placerPanneauMotifs([vb], p).map((x) => x.matrice);
}

/** Ramène un élément dans le déroulé (taille minimale 5 mm). */
export function contenir<T extends { y: number; hauteur: number; x?: number; largeur?: number }>(el: T, l: number, h: number): T {
  const hauteur = Math.min(h, Math.max(5, el.hauteur));
  const out = { ...el, hauteur, y: Math.min(h - hauteur, Math.max(0, el.y)) };
  if (el.x !== undefined && el.largeur !== undefined) {
    const largeur = Math.min(l, Math.max(5, el.largeur));
    Object.assign(out, { largeur, x: Math.min(l - largeur, Math.max(0, el.x)) });
  }
  return out;
}

/** Magnétisme : la position (ou l’un des bords donnés en décalages) la plus proche d’une cible, à `seuil` près. */
export function aimanter(v: number, decalages: number[], cibles: number[], seuil: number): number {
  let best = v, ecart = seuil;
  for (const d of decalages)
    for (const c of cibles) {
      const e = Math.abs(v + d - c);
      if (e < ecart) {
        ecart = e;
        best = c - d;
      }
    }
  return best;
}

/** Cibles du magnétisme : bords du déroulé, axe du membre (face visible), bords des autres éléments. */
export function cibles(p: PieceTatouage, sauf: string): { x: number[]; y: number[] } {
  const { l, h } = dimensions(p);
  const x = [0, l / 2, l], y = [0, h / 2, h];
  for (const b of p.bandes) if (b.id !== sauf) y.push(b.y, b.y + b.hauteur);
  for (const q of p.panneaux)
    if (q.id !== sauf) {
      x.push(q.x, q.x + q.largeur);
      y.push(q.y, q.y + q.hauteur);
    }
  return { x, y };
}

/** Identifiants des motifs utilisés, sans doublon, dans l’ordre d’apparition. */
export function motifsDe(p: PieceTatouage): string[] {
  return [...new Set([...p.bandes.flatMap((b) => b.sequence), ...p.panneaux.flatMap((q) => [...(q.motif ? [q.motif] : []), ...(q.autres ?? [])])])];
}
