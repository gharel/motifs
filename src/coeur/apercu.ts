// Aperçu sur la pièce (proposition 012) : poser un dessin sur la photo d’une pièce,
// en perspective (quatre coins) ou enroulé sur un cylindre vu de face (axe vertical).

import { appliquerH, homographie, type Point } from "./image";

/** Pour un pixel de la photo, coordonnées dans le dessin (en pixels du dessin), facteur d’ombre (0 à 1), ou null. */
export type Projection = (x: number, y: number) => { u: number; v: number; ombre: number } | null;

/** Perspective : le rectangle du dessin (l × h) va sur les quatre coins (haut gauche, haut droit, bas droit, bas gauche). */
export function projectionPerspective(coins: Point[], l: number, h: number): Projection {
  const inverse = homographie(coins, [
    [0, 0],
    [l, 0],
    [l, h],
    [0, h],
  ]);
  return (x, y) => {
    const [u, v] = appliquerH(inverse, x, y);
    return u >= 0 && v >= 0 && u < l && v < h ? { u, v, ombre: 1 } : null;
  };
}

export interface Cylindre {
  /** Axe vertical (x en pixels de la photo) et haut de la bande (y). */
  axe: number;
  haut: number;
  /** Rayon apparent en pixels de la photo. */
  rayon: number;
  /** Diamètre réel (mm) : fixe l’échelle de la bande. */
  diametre: number;
  /** Rotation de la pièce (degrés). */
  rotation: number;
}

/**
 * Cylindre vu de face : un point de la face visible à l’abscisse x correspond à l’angle θ = asin((x − axe) / rayon) ;
 * l’abscisse sur la frise est θ·R réel (+ rotation). Le dessin mesure `lMm` × `hMm` et `pxParMm` pixels par mm.
 */
export function projectionCylindre(c: Cylindre, lMm: number, hMm: number, pxParMm: number): Projection {
  const echelle = (2 * c.rayon) / c.diametre; // pixels de photo par mm
  const circ = Math.PI * c.diametre;
  const hauteurBande = hMm * echelle;
  const decalage = (c.rotation / 360) * circ;
  return (x, y) => {
    const dy = y - c.haut;
    if (dy < 0 || dy >= hauteurBande) return null;
    const s = (x - c.axe) / c.rayon;
    if (s <= -1 || s >= 1) return null;
    const theta = Math.asin(s);
    let xMm = (theta / (2 * Math.PI)) * circ + lMm / 2 + decalage;
    xMm = ((xMm % circ) + circ) % circ;
    if (xMm >= lMm) return null;
    // Ombre douce vers les bords (lumière de face).
    return { u: xMm * pxParMm, v: (dy / echelle) * pxParMm, ombre: 0.55 + 0.45 * Math.cos(theta) };
  };
}

export interface OptionsPose {
  opacite: number;
  mode: "multiplier" | "normal";
  /** Couleur de l’encre posée (r, g, b de 0 à 255). */
  couleur: [number, number, number];
}

/**
 * Compose : la photo (RGBA l × h), le dessin rastérisé (alpha = encre, ld × hd), la projection.
 * Rend une nouvelle image RGBA.
 */
export function poser(photo: Uint8ClampedArray, l: number, h: number, dessin: Uint8ClampedArray, ld: number, hd: number, p: Projection, o: OptionsPose): Uint8ClampedArray {
  const sortie = new Uint8ClampedArray(photo);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < l; x++) {
      const q = p(x + 0.5, y + 0.5);
      if (!q) continue;
      const u = Math.min(ld - 1, Math.max(0, Math.floor(q.u))), v = Math.min(hd - 1, Math.max(0, Math.floor(q.v)));
      const a = (dessin[(v * ld + u) * 4 + 3] / 255) * o.opacite * q.ombre;
      if (!a) continue;
      const i = (y * l + x) * 4;
      for (let k = 0; k < 3; k++) {
        const fond = sortie[i + k];
        const encre = o.mode === "multiplier" ? (fond * o.couleur[k]) / 255 : o.couleur[k];
        sortie[i + k] = Math.round(fond * (1 - a) + encre * a);
      }
    }
  return sortie;
}
