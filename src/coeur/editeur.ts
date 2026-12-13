// Éditeur vectoriel (spec 031) : formes éditables, géométrie, symétries, découpe d’un tracé, annulation.
// Sans DOM : la vue rend les formes (SVG à l’écran, toile pour l’enregistrement) puis vectorise comme une photo.

import { analyser, aplatir, appliquer, type Boite, IDENTITE, lireViewBox, type Matrice, multiplier, type Polyligne } from "./chemin";
import type { Trace } from "../types";

/** Côté du plan de travail carré, en unités de l’éditeur. */
export const TAILLE = 1000;

export type Pt = [number, number];

interface Base {
  id: string;
  /** Vrai : la forme efface ce qui est dessous (œil percé, gorge). */
  creux: boolean;
  /** Position, rotation, échelle : coordonnées locales → plan de travail. */
  m: Matrice;
  /** Copies nées d’une même symétrie : sélectionnées ensemble. */
  groupe?: string;
}

export type Forme = Base &
  (
    | { genre: "contour"; anneaux: Pt[][] }
    | { genre: "trait"; points: Pt[]; epaisseur: number; ferme: boolean }
    | { genre: "ellipse"; rx: number; ry: number; interieur: number }
    | { genre: "rectangle"; l: number; h: number; rayon: number }
    | { genre: "polygone"; cotes: number; r: number; etoile: number }
    | { genre: "spirale"; tours: number; r: number; epaisseur: number }
  );

export type Genre = Forme["genre"];

export interface Edition {
  version: 1;
  formes: Forme[];
}

export interface Symetrie {
  miroir: "aucun" | "vertical" | "horizontal" | "deux";
  /** Répétitions autour du centre, 1 = aucune. */
  rotation: number;
}

// ---------- Matrices ----------

export const translation = (x: number, y: number): Matrice => [1, 0, 0, 1, x, y];

export function rotation(a: number, cx = 0, cy = 0): Matrice {
  const c = Math.cos(a), s = Math.sin(a);
  return [c, s, -s, c, cx - c * cx + s * cy, cy - s * cx - c * cy];
}

export function echelle(sx: number, sy: number, cx = 0, cy = 0): Matrice {
  return [sx, 0, 0, sy, cx - sx * cx, cy - sy * cy];
}

export function inverse(m: Matrice): Matrice {
  const [a, b, c, d, e, f] = m;
  const det = a * d - b * c || 1e-12;
  return [d / det, -b / det, -c / det, a / det, (c * f - d * e) / det, (b * e - a * f) / det];
}

/** Facteur d’échelle moyen d’une matrice (pour l’épaisseur des traits). */
export const facteur = (m: Matrice) => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));

// ---------- Géométrie des formes ----------

const n = (v: number) => String(Math.round(v * 100) / 100);
const polygoneD = (p: Pt[], fermer = true) => (p.length ? `M${p.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}${fermer ? "Z" : ""}` : "");

function cercle(rx: number, ry: number, sens = 1): Pt[] {
  const k = Math.max(48, Math.min(180, Math.ceil(Math.max(rx, ry) / 2)));
  return Array.from({ length: k }, (_, i) => {
    const a = (sens * 2 * Math.PI * i) / k;
    return [rx * Math.cos(a), ry * Math.sin(a)] as Pt;
  });
}

function rectangleArrondi(l: number, h: number, rayon: number): Pt[] {
  const r = Math.max(0, Math.min(rayon, l / 2, h / 2));
  const x0 = -l / 2, y0 = -h / 2, x1 = l / 2, y1 = h / 2;
  if (r < 0.01) return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const pts: Pt[] = [];
  const coins: [number, number, number][] = [[x1 - r, y0 + r, -Math.PI / 2], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, Math.PI / 2], [x0 + r, y0 + r, Math.PI]];
  for (const [cx, cy, a0] of coins) for (let i = 0; i <= 8; i++) pts.push([cx + r * Math.cos(a0 + (i * Math.PI) / 16), cy + r * Math.sin(a0 + (i * Math.PI) / 16)]);
  return pts;
}

function polygone(cotes: number, r: number, etoile: number): Pt[] {
  const k = Math.max(3, Math.round(cotes));
  const pts: Pt[] = [];
  for (let i = 0; i < k * (etoile > 0 ? 2 : 1); i++) {
    const rr = etoile > 0 && i % 2 ? r * etoile : r;
    const a = -Math.PI / 2 + (i * Math.PI * 2) / (k * (etoile > 0 ? 2 : 1));
    pts.push([rr * Math.cos(a), rr * Math.sin(a)]);
  }
  return pts;
}

function spirale(tours: number, r: number): Pt[] {
  const total = Math.max(0.5, tours) * 2 * Math.PI;
  const k = Math.ceil(tours * 72);
  return Array.from({ length: k + 1 }, (_, i) => {
    const t = (i / k) * total;
    const rr = (r * t) / total;
    return [rr * Math.cos(t), rr * Math.sin(t)] as Pt;
  });
}

/** Vrai pour les formes rendues par un trait épais (trait, spirale), faux pour les surfaces. */
export const estTrait = (f: Forme) => f.genre === "trait" || f.genre === "spirale";

/** Épaisseur du trait en coordonnées locales. */
export const epaisseur = (f: Forme) => (f.genre === "trait" || f.genre === "spirale" ? f.epaisseur : 0);

/** Lignes de la forme en coordonnées locales : contours fermés d’une surface, ou ligne d’un trait. */
export function lignesLocales(f: Forme): Pt[][] {
  switch (f.genre) {
    case "contour":
      return f.anneaux;
    case "trait":
      return [f.points];
    case "ellipse":
      return f.interieur > 0 ? [cercle(f.rx, f.ry), cercle(f.rx * f.interieur, f.ry * f.interieur, -1)] : [cercle(f.rx, f.ry)];
    case "rectangle":
      return [rectangleArrondi(f.l, f.h, f.rayon)];
    case "polygone":
      return [polygone(f.cotes, f.r, f.etoile)];
    case "spirale":
      return [spirale(f.tours, f.r)];
  }
}

/** Chemin SVG de la forme en coordonnées locales. */
export function dLocal(f: Forme): string {
  const fermer = !estTrait(f) || (f.genre === "trait" && f.ferme);
  return lignesLocales(f)
    .map((l) => polygoneD(l, fermer))
    .join("");
}

/** Lignes de la forme sur le plan de travail. */
export function lignes(f: Forme): Pt[][] {
  return lignesLocales(f).map((l) => l.map(([x, y]) => appliquer(f.m, x, y)));
}

export function boiteForme(f: Forme): Boite {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const l of lignes(f))
    for (const [x, y] of l) {
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
  if (!Number.isFinite(x0)) return { x: 0, y: 0, l: 0, h: 0 };
  const e = (epaisseur(f) * facteur(f.m)) / 2;
  return { x: x0 - e, y: y0 - e, l: x1 - x0 + 2 * e, h: y1 - y0 + 2 * e };
}

export function boiteFormes(formes: readonly Forme[]): Boite | null {
  if (!formes.length) return null;
  const bs = formes.map(boiteForme);
  const x0 = Math.min(...bs.map((b) => b.x)), y0 = Math.min(...bs.map((b) => b.y));
  const x1 = Math.max(...bs.map((b) => b.x + b.l)), y1 = Math.max(...bs.map((b) => b.y + b.h));
  return { x: x0, y: y0, l: x1 - x0, h: y1 - y0 };
}

function dansPolygone(p: Pt[], x: number, y: number): boolean {
  let dedans = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i], [xj, yj] = p[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dedans = !dedans;
  }
  return dedans;
}

export function distanceSegment(x: number, y: number, [ax, ay]: Pt, [bx, by]: Pt): number {
  const dx = bx - ax, dy = by - ay;
  const t = dx || dy ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))) : 0;
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}

/** La forme couvre-t-elle ce point du plan de travail (à `tol` près) ? */
export function toucher(f: Forme, x: number, y: number, tol: number): boolean {
  const ls = lignes(f);
  if (estTrait(f)) {
    const e = (epaisseur(f) * facteur(f.m)) / 2 + tol;
    const fermer = f.genre === "trait" && f.ferme;
    for (const l of ls) {
      for (let i = 1; i < l.length; i++) if (distanceSegment(x, y, l[i - 1], l[i]) <= e) return true;
      if (fermer && l.length > 2 && distanceSegment(x, y, l[l.length - 1], l[0]) <= e) return true;
    }
    return false;
  }
  let dedans = false;
  for (const l of ls) if (dansPolygone(l, x, y)) dedans = !dedans;
  if (dedans) return true;
  if (tol > 0) for (const l of ls) for (let i = 0; i < l.length; i++) if (distanceSegment(x, y, l[i], l[(i + 1) % l.length]) <= tol) return true;
  return false;
}

/** Forme calculée → points éditables (contour ou trait), même rendu. */
export function enPoints(f: Forme): Forme {
  if (f.genre === "contour" || f.genre === "trait") return f;
  const { id, creux, m, groupe } = f;
  const base = { id, creux, m, ...(groupe ? { groupe } : {}) };
  if (f.genre === "spirale") return { ...base, genre: "trait", points: simplifier(lignesLocales(f)[0], 0.3), epaisseur: f.epaisseur, ferme: false };
  return { ...base, genre: "contour", anneaux: lignesLocales(f).map((l) => l.map(([x, y]) => [x, y] as Pt)) };
}

// ---------- Simplification (Douglas-Peucker) ----------

export function simplifier(p: Pt[], tol: number): Pt[] {
  if (p.length < 3) return p.slice();
  const garde = new Uint8Array(p.length);
  garde[0] = garde[p.length - 1] = 1;
  const pile: [number, number][] = [[0, p.length - 1]];
  while (pile.length) {
    const [a, b] = pile.pop()!;
    let max = -1, k = -1;
    for (let i = a + 1; i < b; i++) {
      const d = distanceSegment(p[i][0], p[i][1], p[a], p[b]);
      if (d > max) {
        max = d;
        k = i;
      }
    }
    if (max > tol) {
      garde[k] = 1;
      pile.push([a, k], [k, b]);
    }
  }
  return p.filter((_, i) => garde[i]);
}

/** Simplifie un contour fermé : coupé en deux au point le plus éloigné du premier, pour garder les deux moitiés. */
export function simplifierFerme(p: Pt[], tol: number): Pt[] {
  if (p.length < 4) return p.slice();
  let k = 1, max = 0;
  for (let i = 1; i < p.length; i++) {
    const d = Math.hypot(p[i][0] - p[0][0], p[i][1] - p[0][1]);
    if (d > max) {
      max = d;
      k = i;
    }
  }
  const a = simplifier(p.slice(0, k + 1), tol), b = simplifier([...p.slice(k), p[0]], tol);
  return [...a, ...b.slice(1, -1)];
}

// ---------- Symétries ----------

let compteur = 0;
export const nouvelId = () => `f${Date.now().toString(36)}${(compteur++).toString(36)}`;

/** La forme et ses copies symétriques autour du centre du plan de travail (même groupe). */
export function symetriques(f: Forme, s: Symetrie): Forme[] {
  const c = TAILLE / 2;
  const miroirs: Matrice[] = [IDENTITE];
  if (s.miroir === "vertical" || s.miroir === "deux") miroirs.push(echelle(-1, 1, c, c));
  if (s.miroir === "horizontal" || s.miroir === "deux") miroirs.push(echelle(1, -1, c, c));
  if (s.miroir === "deux") miroirs.push(echelle(-1, -1, c, c));
  const k = Math.max(1, Math.round(s.rotation));
  if (miroirs.length === 1 && k === 1) return [f];
  const groupe = f.groupe ?? nouvelId();
  const sortie: Forme[] = [];
  for (let i = 0; i < k; i++)
    for (const mi of miroirs) {
      const m = multiplier(multiplier(rotation((2 * Math.PI * i) / k, c, c), mi), f.m);
      sortie.push({ ...structuredClone(f), m, groupe, id: i === 0 && mi === IDENTITE ? f.id : nouvelId() });
    }
  return sortie;
}

// ---------- Tracé existant → contours éditables ----------

function aire(p: Pt[]): number {
  let s = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += (p[j][0] - p[i][0]) * (p[j][1] + p[i][1]);
  return Math.abs(s) / 2;
}

/**
 * Découpe un tracé en contours (un contour extérieur et ses trous), recadré au centre du plan de travail
 * avec une marge. Un sous-chemin dans un nombre impair d’autres est un trou, rattaché au plus petit qui le contient.
 */
export function contoursDeTrace(trace: Trace, marge = 80): Forme[] {
  const vb = lireViewBox(trace.viewBox);
  const cote = TAILLE - 2 * marge;
  const k = cote / Math.max(vb.l, vb.h, 1e-6);
  const ox = (TAILLE - vb.l * k) / 2 - vb.x * k, oy = (TAILLE - vb.h * k) / 2 - vb.y * k;
  const brutes: Polyligne[] = aplatir(analyser(trace.d), 0.5 / k).filter((l) => l.length > 2);
  const anneaux = brutes.map((l) => {
    const p = l.map(([x, y]) => [x * k + ox, y * k + oy] as Pt);
    const [px, py] = p[p.length - 1];
    if (px === p[0][0] && py === p[0][1]) p.pop();
    return simplifierFerme(p, 0.8);
  });
  const aires = anneaux.map(aire);
  const contenants = anneaux.map((a, i) => anneaux.map((_, j) => j).filter((j) => j !== i && aires[j] > aires[i] && dansPolygone(anneaux[j], a[0][0], a[0][1])));
  const formes = new Map<number, Pt[][]>();
  anneaux.forEach((a, i) => {
    const c = contenants[i];
    if (c.length % 2 === 0) formes.set(i, [a]);
  });
  anneaux.forEach((a, i) => {
    const c = contenants[i];
    if (c.length % 2 === 1) {
      const parent = c.filter((j) => formes.has(j)).sort((x, y) => aires[x] - aires[y])[0];
      if (parent !== undefined) formes.get(parent)!.push(a);
    }
  });
  return [...formes.values()].map((a) => ({ id: nouvelId(), creux: false, m: IDENTITE, genre: "contour", anneaux: a }));
}

// ---------- Annuler, rétablir ----------

export class Historique<T> {
  private passe: T[] = [];
  private futur: T[] = [];
  constructor(
    private present: T,
    private readonly max = 100,
  ) {}
  get courant(): T {
    return this.present;
  }
  get peutAnnuler(): boolean {
    return this.passe.length > 0;
  }
  get peutRetablir(): boolean {
    return this.futur.length > 0;
  }
  pousser(etat: T): void {
    this.passe.push(this.present);
    if (this.passe.length > this.max) this.passe.shift();
    this.present = etat;
    this.futur = [];
  }
  annuler(): T | null {
    const e = this.passe.pop();
    if (e === undefined) return null;
    this.futur.push(this.present);
    this.present = e;
    return e;
  }
  retablir(): T | null {
    const e = this.futur.pop();
    if (e === undefined) return null;
    this.passe.push(this.present);
    this.present = e;
    return e;
  }
}

// ---------- Lecture d’une édition enregistrée ----------

const GENRES: Record<Genre, string[]> = {
  contour: ["anneaux"],
  trait: ["points", "epaisseur", "ferme"],
  ellipse: ["rx", "ry", "interieur"],
  rectangle: ["l", "h", "rayon"],
  polygone: ["cotes", "r", "etoile"],
  spirale: ["tours", "r", "epaisseur"],
};

export function lireEdition(x: unknown): Edition | null {
  if (!x || typeof x !== "object") return null;
  const e = x as { version?: unknown; formes?: unknown };
  if (e.version !== 1 || !Array.isArray(e.formes)) return null;
  for (const f of e.formes as Record<string, unknown>[]) {
    const champs = GENRES[f?.genre as Genre];
    if (!champs || typeof f.id !== "string" || typeof f.creux !== "boolean" || !Array.isArray(f.m) || f.m.length !== 6) return null;
    if (champs.some((c) => !(c in f))) return null;
  }
  return e as Edition;
}
