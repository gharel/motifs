// Compositions au hasard (frise et pièce de tatouage) : un tirage reproductible à partir d’une graine,
// dans une réserve de motifs choisie par l’utilisateur (une aire, ou Mes motifs).

import type { Symetrie } from "../types";
import type { Boite } from "./chemin";
import { contenir, dimensions, estMembre, placerPanneauMotifs, type Bande, type Panneau, type PieceTatouage, type Rotation } from "./tatouage";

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

/** Un motif de la réserve : sa boîte (pour ses proportions), son sujet et ses techniques. */
export interface Candidat {
  id: string;
  vb: Boite;
  type: string;
  techniques?: string[];
}

/**
 * Motifs qui se prêtent à une composition : les objets ne sont gardés que gravés, pétroglyphes ou
 * tatoués (une silhouette d’herminette ou de casse-tête ferait une tache pleine). Pour un tatouage,
 * les motifs relevés en tatouage passent d’abord, s’ils sont assez nombreux.
 */
export function trier(reserve: Candidat[], tatouage: boolean): Candidat[] {
  const traces = new Set(["tatouage", "petroglyphe", "gravure"]);
  const ok = reserve.filter((c) => c.type !== "objet" || (c.techniques ?? []).some((t) => traces.has(t)));
  const base = ok.length >= 6 ? ok : reserve;
  if (!tatouage) return base;
  const tatoues = base.filter((c) => c.techniques?.includes("tatouage"));
  return tatoues.length >= 20 ? tatoues : base;
}

const entre = (a: Alea, min: number, max: number) => min + a() * (max - min);
const entier = (a: Alea, min: number, max: number) => Math.floor(entre(a, min, max + 1));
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
/** Motifs pour un panneau central : un sujet figuré de préférence. */
const pourCentre = (c: Candidat) => ["figure-humaine", "visage-yeux", "animal"].includes(c.type) && ratio(c) >= 0.4 && ratio(c) <= 2.2;
const pourPavage = (c: Candidat) => ratio(c) >= 0.5 && ratio(c) <= 2;

const SYMETRIES: [Symetrie, number][] = [["translation", 3], ["miroir", 3], ["retournement", 2], ["demi-tour", 2]];

export interface FriseAuHasard {
  sequence: string[];
  symetrie: Symetrie;
  filets: 0 | 1 | 2;
  negatif: boolean;
}

/** Frise au hasard : un à quatre motifs, une symétrie, des filets. */
export function friseAuHasard(reserve: Candidat[], a: Alea): FriseAuHasard {
  const tirer = tireur(trier(reserve, false), a);
  const n = pese(a, [[1, 2], [2, 3], [3, 3], [4, 2]]);
  return {
    sequence: Array.from({ length: n }, () => tirer(pourBande).id),
    symetrie: pese(a, SYMETRIES),
    filets: pese<0 | 1 | 2>(a, [[0, 1], [1, 2], [2, 2]]),
    negatif: a() < 0.1,
  };
}

/** Rangée de la composition : une bande qui fait le tour, ou une rangée de panneaux. */
type Rangee = { sorte: "bande"; h: number } | { sorte: "panneaux"; h: number };

/** Découpe la hauteur en rangées : bandes en haut et en bas, une ou plusieurs rangées de panneaux entre. */
function rangees(h: number, a: Alea): Rangee[] {
  const ecart = Math.max(2, Math.min(5, h * 0.012));
  const sortie: Rangee[] = [];
  const bande = (min: number, max: number) => ({ sorte: "bande" as const, h: Math.min(max, Math.max(min, entre(a, min, max))) });
  const groupe = () => {
    // Une bande large, parfois flanquée d’une bande fine.
    const g: Rangee[] = [bande(14, Math.min(30, h * 0.12))];
    if (a() < 0.6) g[a() < 0.5 ? "push" : "unshift"](bande(7, 11));
    return g;
  };
  const panneaux = () => ({ sorte: "panneaux" as const, h: entre(a, Math.max(35, h * 0.2), Math.max(40, Math.min(140, h * 0.38))) });
  const total = (r: Rangee[]) => r.reduce((s, x) => s + x.h + ecart, 0);
  sortie.push(...groupe());
  // Panneaux et bandes alternent tant qu’il reste de la place pour une rangée de panneaux et un groupe final.
  for (let i = 0; i < 6; i++) {
    const p = panneaux();
    if (total(sortie) + p.h + ecart + 30 > h) break;
    sortie.push(p);
    const g = groupe();
    if (total(sortie) + total(g) > h) break;
    sortie.push(...g);
  }
  if (!sortie.some((r) => r.sorte === "panneaux") && h > 60) sortie.splice(1, 0, { sorte: "panneaux", h: Math.max(20, h - total(sortie) - ecart - 4) });
  // Une bande ferme toujours le bas.
  if (sortie[sortie.length - 1].sorte !== "bande") sortie.push(bande(12, 22));
  // La place qui reste se répartit entre les rangées de panneaux, et non dans une seule rangée étirée.
  const reste = h - total(sortie) + ecart;
  const rangs = sortie.filter((r) => r.sorte === "panneaux");
  const somme = rangs.reduce((s, r) => s + r.h, 0);
  if (rangs.length && somme + reste > 20) for (const r of rangs) r.h += (reste * r.h) / somme;
  else sortie[sortie.length - 1].h += reste;
  return sortie.filter((r) => r.h >= 5);
}

function bandeAuHasard(id: string, y: number, haut: number, tirer: ReturnType<typeof tireur>, a: Alea): Bande {
  const fine = haut < 12;
  const n = fine ? 1 : pese(a, [[1, 3], [2, 3], [3, 2]]);
  return {
    id,
    y,
    hauteur: haut,
    sequence: Array.from({ length: n }, () => tirer(pourBande).id),
    espacement: arrondi(entre(a, fine ? 0.5 : 1, fine ? 2 : 4) * 2) / 2,
    symetrie: pese(a, SYMETRIES),
    filets: fine ? pese<0 | 1 | 2>(a, [[0, 3], [1, 1]]) : pese<0 | 1 | 2>(a, [[0, 1], [1, 2], [2, 2]]),
    epaisseurFilet: 1,
    ecartFilet: 1.5,
  };
}

/** Un panneau pavé : colonnes, autant de motifs que de cases (tous différents) ou deux en damier. */
function pavage(id: string, cadre: { x: number; y: number; largeur: number; hauteur: number }, tirer: ReturnType<typeof tireur>, a: Alea): Panneau {
  const premier = tirer(pourPavage);
  const colonnes = Math.max(1, Math.min(6, Math.round(cadre.largeur / Math.max(12, (cadre.hauteur / entier(a, 2, 4)) * ratio(premier)))));
  const base: Panneau = { id, ...cadre, motif: premier.id, miroir: false, rotation: 0, pavage: Math.max(2, colonnes), alterne: pese(a, SYMETRIES) };
  const cases = placerPanneauMotifs([premier.vb], base).length;
  const nb = pese(a, [[1, 1], [2, 2], [Math.min(cases, 24), 6]]);
  return { ...base, autres: Array.from({ length: Math.max(0, nb - 1) }, () => tirer(pourPavage).id) };
}

/**
 * Pièce de tatouage au hasard sur la zone donnée : bandes qui font le tour, et rangées de panneaux
 * autour de l’axe de la face visible (un motif figuré au centre, des pavages de part et d’autre,
 * symétriques ou non). Les mesures de la zone restent celles de `base`.
 */
export function tatouageAuHasard(base: PieceTatouage, reserve: Candidat[], a: Alea, ident: (prefixe: string) => string): PieceTatouage {
  const { l, h } = dimensions(base);
  const tirer = tireur(trier(reserve, true), a);
  const ecart = Math.max(2, Math.min(5, h * 0.012));
  const bandes: Bande[] = [];
  const panneaux: Panneau[] = [];
  let y = 0;
  for (const r of rangees(h, a)) {
    const haut = Math.min(r.h, h - y);
    if (r.sorte === "bande") bandes.push(contenir(bandeAuHasard(ident("bande"), arrondi(y), arrondi(haut), tirer, a), l, h));
    else {
      // Centre : un sujet figuré, aussi large que ses proportions le permettent.
      const c = tirer(pourCentre);
      const lc = Math.min(l * 0.34, Math.max(haut * 0.5, haut * ratio(c)));
      const xc = l / 2 - lc / 2;
      const rot = pese<Rotation>(a, [[0, 6], [180, 1]]);
      panneaux.push(contenir({ id: ident("panneau"), x: arrondi(xc), y: arrondi(y), largeur: arrondi(lc), hauteur: arrondi(haut), motif: c.id, miroir: false, rotation: rot, pavage: 1 }, l, h));
      // Côtés : un pavage de chaque côté, le second en miroir du premier ou tiré à part.
      const place = (l - lc) / 2 - 2 * ecart;
      if (place > 15) {
        const ls = estMembre(base) ? Math.min(place, entre(a, place * 0.55, place)) : place;
        const gauche = pavage(ident("panneau"), { x: arrondi(xc - ecart - ls), y: arrondi(y), largeur: arrondi(ls), hauteur: arrondi(haut) }, tirer, a);
        const droite = a() < 0.6 ? { ...gauche, id: ident("panneau"), x: arrondi(xc + lc + ecart), miroir: true } : pavage(ident("panneau"), { x: arrondi(xc + lc + ecart), y: arrondi(y), largeur: arrondi(ls), hauteur: arrondi(haut) }, tirer, a);
        panneaux.push(contenir(gauche, l, h), contenir(droite, l, h));
        // Membre : le dos, de part et d’autre de la jointure, reçoit un pavage de plus.
        const dos = xc - 2 * ecart - ls;
        if (estMembre(base) && dos > 20 && a() < 0.75) {
          const lp = dos - ecart;
          const p = pavage(ident("panneau"), { x: 0, y: arrondi(y), largeur: arrondi(lp), hauteur: arrondi(haut) }, tirer, a);
          panneaux.push(contenir(p, l, h), contenir({ ...p, id: ident("panneau"), x: arrondi(l - lp), miroir: !p.miroir }, l, h));
        }
      }
    }
    y += haut + ecart;
    if (y >= h) break;
  }
  return { ...base, bandes, panneaux };
}
