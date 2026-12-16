// Compositions au hasard (frise et pièce de tatouage) : un tirage reproductible à partir d’une graine,
// dans une réserve de motifs choisie par l’utilisateur (une aire, ou Mes motifs).

import type { Symetrie } from "../types";
import type { Boite } from "./chemin";
import { composerBande, contenir, dimensions, estMembre, placerPanneauMotifs, type Bande, type Panneau, type PieceTatouage } from "./tatouage";

/** Tirage dans [0, 1). */
export type Alea = () => number;

/** Générateur à graine (mulberry32) : le même tirage pour la même graine. */
export function graine(n: number): Alea {
  let a = n >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Un motif de la réserve : sa boîte (pour ses proportions), son sujet, ses techniques et la finesse de son tracé. */
export interface Candidat {
  id: string;
  vb: Boite;
  type: string;
  techniques?: string[];
  /** Richesse du tracé (longueur de son chemin) : un motif très détaillé s’empâte en petit. */
  detail?: number;
  /** Aplat presque plein (bande noire) : une tache dans une composition tirée au hasard. */
  plein?: boolean;
}

const TRACES = ["tatouage", "petroglyphe", "gravure"];

/**
 * Motifs qui se prêtent à une composition : ni aplat plein, ni objet, sauf gravé, pétroglyphe ou
 * tatoué (une silhouette d’herminette ou de casse-tête ferait une tache pleine). Pour un tatouage,
 * les motifs relevés en tatouage passent d’abord, s’ils sont assez nombreux.
 */
export function trier(reserve: Candidat[], tatouage: boolean): Candidat[] {
  const ok = reserve.filter((c) => !c.plein && (c.type !== "objet" || (c.techniques ?? []).some((t) => TRACES.includes(t))));
  const base = ok.length >= 6 ? ok : reserve;
  if (!tatouage) return base;
  const tatoues = base.filter((c) => c.techniques?.includes("tatouage"));
  return tatoues.length >= 20 ? tatoues : base;
}

/**
 * Une seule main par composition : si la réserve mêle des techniques (pétroglyphes au trait épais et
 * bambous finement gravés), on en tire une, d’autant plus souvent qu’elle est fournie.
 */
function uneTechnique(reserve: Candidat[], a: Alea, minimum: number): Candidat[] {
  const groupes = [...new Set(reserve.map((c) => c.techniques?.[0] ?? ""))].map((t) => reserve.filter((c) => (c.techniques?.[0] ?? "") === t)).filter((g) => g.length >= minimum);
  return groupes.length ? pese(a, groupes.map((g): [Candidat[], number] => [g, g.length])) : reserve;
}

const entre = (a: Alea, min: number, max: number) => min + a() * (max - min);
const un = <T>(a: Alea, liste: readonly T[]): T => liste[Math.min(liste.length - 1, Math.floor(a() * liste.length))];
/** Tirage pondéré : [valeur, poids]. */
function pese<T>(a: Alea, choix: [T, number][]): T {
  let r = a() * choix.reduce((s, [, p]) => s + p, 0);
  for (const [v, p] of choix) if ((r -= p) < 0) return v;
  return choix[choix.length - 1][0];
}
const arrondi = (v: number) => Math.round(v);
const ratio = (c: Candidat) => c.vb.l / c.vb.h;

/**
 * Tirage sans remise tant que la réserve n’est pas épuisée : les motifs varient le plus possible.
 * Un filtre restreint le tirage (proportions, sujet) ; sans candidat, on tire dans toute la réserve.
 */
export function tireur(reserve: Candidat[], a: Alea) {
  let restants = [...reserve];
  return (filtre: (c: Candidat) => boolean = () => true): Candidat => {
    if (!restants.length) restants = [...reserve];
    let ok = restants.filter(filtre);
    if (!ok.length) ok = reserve.filter(filtre);
    if (!ok.length) ok = restants;
    const c = un(a, ok);
    restants = restants.filter((x) => x !== c);
    return c;
  };
}

/** Motifs qui se répètent bien en bande : ni trop étroits, ni déjà des frises très allongées. */
const pourBande = (c: Candidat) => ratio(c) >= 0.45 && ratio(c) <= 3;
/** Sujets qui ont un haut et un bas : on ne les pose pas la tête en bas. */
const FIGURES = ["figure-humaine", "visage-yeux", "animal", "vegetal", "objet"];
/** Motifs pour un panneau central : un sujet figuré de préférence. */
const pourCentre = (c: Candidat) => ["figure-humaine", "visage-yeux", "animal"].includes(c.type) && ratio(c) >= 0.4 && ratio(c) <= 2.2;
const pourPavage = (c: Candidat) => ratio(c) >= 0.5 && ratio(c) <= 2;

const SYMETRIES: [Symetrie, number][] = [["translation", 3], ["miroir", 3], ["retournement", 2], ["demi-tour", 2]];
const symetriePour = (cs: Candidat[], a: Alea): Symetrie => pese(a, cs.some((c) => FIGURES.includes(c.type)) ? SYMETRIES.slice(0, 2) : SYMETRIES);

/** Finesse en dessous de laquelle se trouve la part `q` de la réserve. */
function seuilDetail(reserve: Candidat[], q: number): number {
  const d = reserve.map((c) => c.detail ?? 0).sort((x, y) => x - y);
  return d[Math.floor((d.length - 1) * q)] ?? Infinity;
}

export interface FriseAuHasard {
  sequence: string[];
  symetrie: Symetrie;
  filets: 0 | 1 | 2;
  negatif: boolean;
}

/** Frise au hasard : un à quatre motifs, une symétrie, des filets. */
export function friseAuHasard(reserve: Candidat[], a: Alea): FriseAuHasard {
  const tirer = tireur(uneTechnique(trier(reserve, false), a, 12), a);
  const n = pese(a, [[1, 2], [2, 4], [3, 3], [4, 1]]);
  const motifs = [tirer(pourBande)];
  // Les suivants ont une finesse voisine du premier : le poids du trait reste égal d’un bout à l’autre.
  const d = motifs[0].detail ?? 0;
  const voisin = (c: Candidat) => pourBande(c) && (c.detail ?? 0) <= d * 3 && (c.detail ?? 0) >= d / 3;
  while (motifs.length < n) motifs.push(tirer(voisin));
  return {
    sequence: motifs.map((c) => c.id),
    symetrie: symetriePour(motifs, a),
    filets: pese<0 | 1 | 2>(a, [[0, 1], [1, 2], [2, 2]]),
    negatif: a() < 0.1,
  };
}

/** Rangée de la composition : une bande qui fait le tour, ou une rangée de panneaux. */
type Rangee = { sorte: "bande"; h: number } | { sorte: "panneaux"; h: number };

/**
 * Découpe la hauteur en rangées : des groupes de bandes en haut, en bas et entre les rangées de
 * panneaux, qui se partagent exactement la hauteur restante. Aucune rangée n’est étirée.
 */
function rangees(h: number, ecart: number, a: Alea): Rangee[] {
  const bande = (min: number, max: number): Rangee => ({ sorte: "bande", h: entre(a, min, Math.max(min, max)) });
  const groupe = (): Rangee[] => {
    // Une bande large, parfois flanquée d’une bande fine.
    const g = [bande(Math.min(14, h * 0.15), Math.min(30, h * 0.12))];
    if (h > 120 && a() < 0.6) g[a() < 0.5 ? "push" : "unshift"](bande(7, 11));
    return g;
  };
  // Entre 60 et 110 mm par rangée de panneaux et son groupe de bandes.
  const n = Math.max(1, Math.min(6, Math.round((h - 25) / entre(a, 70, 120))));
  const groupes = Array.from({ length: n + 1 }, groupe);
  const pris = groupes.flat().reduce((s, r) => s + r.h, 0) + (groupes.flat().length + n - 1) * ecart;
  const parts = Array.from({ length: n }, () => entre(a, 0.8, 1.25));
  const somme = parts.reduce((s, p) => s + p, 0);
  return groupes.flatMap((g, i) => (i < n ? [...g, { sorte: "panneaux" as const, h: Math.max(5, ((h - pris) * parts[i]) / somme) }] : g));
}

/** Bande au hasard : de plusieurs tirages, celui dont les motifs se serrent le mieux sur la longueur. */
function bandeAuHasard(id: string, y: number, haut: number, l: number, membre: boolean, tirer: ReturnType<typeof tireur>, simple: number, a: Alea): Bande {
  const fine = haut < 12;
  const ok = (c: Candidat) => pourBande(c) && (!fine || (c.detail ?? 0) <= simple);
  let mieux: Bande | null = null, note = Infinity;
  for (let k = 0; k < 8 && note > haut * 0.12; k++) {
    const n = fine ? 1 : pese(a, [[1, 3], [2, 4], [3, 1]]);
    const motifs = Array.from({ length: n }, () => tirer(ok));
    const b: Bande = {
      id,
      y,
      hauteur: haut,
      sequence: motifs.map((c) => c.id),
      espacement: arrondi(entre(a, fine ? 0.5 : 1, fine ? 1.5 : 2.5) * 2) / 2,
      symetrie: symetriePour(motifs, a),
      filets: fine ? pese<0 | 1 | 2>(a, [[0, 3], [1, 1]]) : pese<0 | 1 | 2>(a, [[0, 1], [1, 3], [2, 1]]),
      epaisseurFilet: 1,
      ecartFilet: 1.5,
    };
    const r = composerBande(motifs, b, l, membre);
    const e = r ? r.espacement : 1e6;
    if (!mieux || e < note) [mieux, note] = [b, e];
  }
  return mieux!;
}

type Cadre = { x: number; y: number; largeur: number; hauteur: number };

/**
 * Un panneau pavé : les colonnes qui remplissent le mieux la hauteur avec des cases de bonne taille,
 * et un, deux (en damier), quelques-uns ou autant de motifs que de cases, tous de proportions voisines.
 */
function pavage(id: string, cadre: Cadre, tirer: ReturnType<typeof tireur>, simple: number, a: Alea): Panneau {
  const cible = Math.max(12, Math.min(entre(a, 20, 34), cadre.largeur / 2, cadre.hauteur / 1.5));
  const ok = (c: Candidat) => pourPavage(c) && (cible > 22 || (c.detail ?? 0) <= simple);
  const premier = tirer(ok);
  const r = ratio(premier);
  let colonnes = 2, note = Infinity;
  for (let c = 2; c <= 10; c++) {
    const cl = cadre.largeur / c, rangs = cadre.hauteur / (cl / r);
    // Vide laissé dans la hauteur, et écart à la taille voulue.
    const n = (rangs < 1 ? 2 : rangs / Math.floor(rangs) - 1) + Math.abs(Math.log(Math.sqrt((cl * cl) / r) / cible)) * 0.8;
    if (n < note) [colonnes, note] = [c, n];
  }
  const base: Panneau = { id, ...cadre, motif: premier.id, miroir: false, rotation: 0, pavage: colonnes };
  const cases = placerPanneauMotifs([premier.vb], base).length;
  const nb = Math.min(cases, pese(a, [[1, 2], [2, 4], [3, 1], [Math.min(cases, 24), 3]]));
  const voisin = (c: Candidat) => ok(c) && ratio(c) <= r * 1.3 && ratio(c) >= r / 1.3;
  const autres = Array.from({ length: nb - 1 }, () => tirer(voisin));
  return { ...base, alterne: symetriePour([premier, ...autres], a), autres: autres.map((c) => c.id) };
}

/**
 * Pièce de tatouage au hasard sur la zone donnée : bandes qui font le tour, et rangées de panneaux
 * autour de l’axe de la face visible (un ou plusieurs motifs figurés empilés au centre, des pavages de
 * part et d’autre, symétriques ou non) qui couvrent toute la largeur. Les mesures restent celles de `base`.
 */
export function tatouageAuHasard(base: PieceTatouage, reserve: Candidat[], a: Alea, ident: (prefixe: string) => string): PieceTatouage {
  const { l, h } = dimensions(base);
  const membre = estMembre(base);
  const choisis = uneTechnique(trier(reserve, true), a, 20);
  const simple = seuilDetail(choisis, 0.4);
  const tirer = tireur(choisis, a);
  const ecart = Math.max(2, Math.min(4, h * 0.01));
  const bandes: Bande[] = [];
  const panneaux: Panneau[] = [];
  const rangs = rangees(h, ecart, a);
  let y = 0;
  for (const [i, r] of rangs.entries()) {
    const y0 = arrondi(y);
    const haut = i === rangs.length - 1 ? h - y0 : arrondi(y + r.h) - y0;
    y += r.h + ecart;
    if (haut < 5) continue;
    if (r.sorte === "bande") {
      bandes.push(contenir(bandeAuHasard(ident("bande"), y0, haut, l, membre, tirer, simple, a), l, h));
      continue;
    }
    // Centre : un sujet figuré, ou plusieurs empilés, qui remplissent la hauteur de la rangée.
    const lmax = l * 0.36;
    const etages = Math.max(1, Math.min(4, Math.round(haut / lmax)));
    const he = (haut - (etages - 1) * ecart) / etages;
    const vise = Math.min(2, lmax / he);
    const c = tirer((x) => pourCentre(x) && ratio(x) <= vise * 1.15 && ratio(x) >= Math.min(0.7, vise * 0.7));
    const lc = arrondi(Math.max(l * 0.12, Math.min(lmax, he * ratio(c))));
    const xc = arrondi(l / 2 - lc / 2);
    for (let e = 0; e < etages; e++)
      panneaux.push(contenir({ id: ident("panneau"), x: xc, y: arrondi(y0 + e * (he + ecart)), largeur: lc, hauteur: Math.floor(he), motif: c.id, miroir: e % 2 === 1, rotation: 0, pavage: 1 }, l, h));
    // Côtés : un pavage de chaque côté, le second en miroir du premier ou tiré à part.
    const place = xc - arrondi(ecart);
    if (place <= 15) continue;
    // Membre assez large : le dos, de part et d’autre de la jointure, reçoit son propre pavage.
    const dos = membre && place > 75 && a() < 0.75 ? arrondi(place * entre(a, 0.35, 0.45)) : 0;
    const ls = dos ? place - dos - arrondi(ecart) : place;
    const paire = (xg: number, largeur: number, memes: boolean) => {
      const gauche = pavage(ident("panneau"), { x: xg, y: y0, largeur, hauteur: haut }, tirer, simple, a);
      const xd = l - xg - largeur;
      const droite = memes ? { ...gauche, id: ident("panneau"), x: xd, miroir: true } : pavage(ident("panneau"), { x: xd, y: y0, largeur, hauteur: haut }, tirer, simple, a);
      panneaux.push(contenir(gauche, l, h), contenir(droite, l, h));
    };
    paire(place - ls, ls, a() < 0.7);
    if (dos) paire(0, dos, true);
  }
  return { ...base, bandes, panneaux };
}
