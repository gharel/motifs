// Entrées et filtres de Mes motifs (spec 028) : les variantes d’une même entrée du dictionnaire de Huukena
// (identifiants perso-patutiki-tT-pPPP-rR-dN) ne font qu’une carte ; de même les motifs de référence d’une
// catégorie des pétroglyphes privés (perso-petro-…-dN).

import type { Motif } from "../types";
import { PREFIXES_CROQUIS, PREFIXES_PHOTOS } from "./prive";
import { normaliser } from "./recherche";

const VARIANTE = /^(perso-patutiki-t(\d)-p(\d+)-r(\d+))-d(\d+)$/;
const VARIANTE_PETRO = /^(perso-petro-[a-z0-9-]+?)-d\d+$/;

/** Clé de l’entrée : l’identifiant sans le numéro de dessin, ou l’identifiant lui-même. */
export function cleEntree(id: string): string {
  return VARIANTE.exec(id)?.[1] ?? VARIANTE_PETRO.exec(id)?.[1] ?? id;
}

/** « Manu (3) » → « Manu ». */
export function nomEntree(nom: string): string {
  return nom.replace(/\s*\(\d+\)$/, "");
}

interface Groupable {
  id: string;
  nom?: string;
  aire?: string;
  personnel?: boolean;
}

/**
 * Clé de l’entrée d’un motif. Te Patutiki : même tome, page et case. Corpus : même aire et même nom
 * (sans accents, signes ni espaces : « Mata hoata » et « matahoata » vont ensemble), quelle que soit la source.
 * Autres motifs personnels : pas de regroupement.
 */
export function cleMotif(m: Groupable): string {
  if (VARIANTE.test(m.id) || VARIANTE_PETRO.test(m.id) || m.personnel || !m.nom || !m.aire) return cleEntree(m.id);
  return `corpus:${m.aire}:${normaliser(m.nom).replace(/ /g, "")}`;
}

export interface Entree<T> {
  motif: T;
  variantes: T[];
}

/** Regroupe par entrée, dans l’ordre de la première apparition ; `motif` est la première variante rencontrée. */
export function regrouper<T extends Groupable>(liste: readonly T[]): Entree<T>[] {
  const parCle = new Map<string, Entree<T>>();
  for (const m of liste) {
    const cle = cleMotif(m);
    const e = parCle.get(cle);
    if (e) e.variantes.push(m);
    else parCle.set(cle, { motif: m, variantes: [m] });
  }
  return [...parCle.values()];
}

export type SourcePerso = "patutiki-1" | "patutiki-2" | "petroglyphes" | "bambous" | "croquis" | "photos" | "releves";
export const SOURCES_PERSO: Record<SourcePerso, string> = {
  "patutiki-1": "Te Patutiki, tome 1",
  "patutiki-2": "Te Patutiki, tome 2",
  petroglyphes: "Pétroglyphes (ouvrages protégés)",
  bambous: "Bambous gravés (ouvrages protégés)",
  croquis: "Carnets de croquis",
  photos: "Relevés de photos",
  releves: "Mes relevés",
};

export function sourcePerso(id: string): SourcePerso {
  if (id.startsWith("perso-petro-lifou-")) return "photos"; // peintures murales de Lifou photographiées
  if (id.startsWith("perso-petro-")) return "petroglyphes";
  if (id.startsWith("perso-bambou-")) return "bambous";
  if (PREFIXES_CROQUIS.some((p) => id.startsWith(p))) return "croquis";
  if (PREFIXES_PHOTOS.some((p) => id.startsWith(p))) return "photos";
  const t = VARIANTE.exec(id)?.[2];
  return t === "1" ? "patutiki-1" : t === "2" ? "patutiki-2" : "releves";
}

/** Lettre initiale, sans accent ni signe (« ènana » → « E », « ’Ua » → « U ») ; « # » si ce n’est pas une lettre. */
export function lettre(nom: string): string {
  const l = normaliser(nom).replace(/[^a-z0-9]/g, "").charAt(0).toUpperCase();
  return /[A-Z]/.test(l) ? l : "#";
}

export type Tri = "recents" | "nom" | "livre" | "num";
export interface FiltresPerso {
  texte: string;
  source: "" | SourcePerso;
  lettre: string;
  type: string;
  aire: string;
  tri: Tri;
}
export const FILTRES_PERSO_VIDES: FiltresPerso = { texte: "", source: "", lettre: "", type: "", aire: "", tri: "recents" };

export function filtresPersoActifs(f: FiltresPerso): number {
  return [f.texte.trim(), f.source, f.lettre, f.type, f.aire].filter(Boolean).length;
}

type Perso = Motif & { note?: string; modifie?: string };

function ordreLivre(id: string): number[] {
  const m = VARIANTE.exec(id);
  return m ? [Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5])] : [9, 0, 0, 0];
}

/** Tri du catalogue : l’ordre du corpus, ou par numéro (`m.num`). */
export type TriCatalogue = "defaut" | "num";
export function triCatalogue(valeur: string | null | undefined): TriCatalogue {
  return valeur === "num" ? "num" : "defaut";
}

/**
 * Par numéro croissant : le corpus d’abord, puis Mes motifs (les deux séries sont numérotées chacune de 1),
 * les motifs sans numéro à la fin, à égalité par identifiant.
 */
function parNumero(a: { id: string; num?: number; personnel?: boolean }, b: { id: string; num?: number; personnel?: boolean }): number {
  return Number(!!a.personnel) - Number(!!b.personnel) || (a.num ?? Infinity) - (b.num ?? Infinity) || a.id.localeCompare(b.id, "fr", { numeric: true });
}

export function trier<T extends Perso>(liste: readonly T[], tri: Tri): T[] {
  const copie = [...liste];
  if (tri === "num") return copie.sort(parNumero);
  if (tri === "nom") return copie.sort((a, b) => nomEntree(a.nom).localeCompare(nomEntree(b.nom), "fr") || a.nom.localeCompare(b.nom, "fr", { numeric: true }));
  if (tri === "livre")
    return copie.sort((a, b) => {
      const [x, y] = [ordreLivre(a.id), ordreLivre(b.id)];
      for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i];
      return 0;
    });
  return copie.sort((a, b) => (b.modifie ?? "").localeCompare(a.modifie ?? ""));
}

export function filtrerPerso<T extends Perso>(liste: readonly T[], f: FiltresPerso): T[] {
  const mots = normaliser(f.texte).split(" ").filter(Boolean);
  const gardes = liste.filter((m) => {
    if (f.source && sourcePerso(m.id) !== f.source) return false;
    if (f.lettre && lettre(m.nom) !== f.lettre) return false;
    if (f.type && m.type !== f.type) return false;
    if (f.aire && m.aire !== f.aire) return false;
    if (!mots.length) return true;
    const index = normaliser([m.nom, ...m.autresNoms, m.note ?? "", m.ile ?? ""].join(" "));
    return mots.every((x) => index.includes(x));
  });
  return trier(gardes, f.tri);
}
