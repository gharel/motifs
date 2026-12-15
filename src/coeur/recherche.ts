// Recherche et filtres du catalogue (spec 002) : insensibles aux accents, à la casse,
// à l’okina et aux apostrophes (« poii » trouve « po’i’i »).

import type { Motif } from "../types";

const SIGNES = /[\u0300-\u036f\u02bb\u02bc\u2018\u2019'`´-]/g;

export function normaliser(texte: string): string {
  return texte.normalize("NFD").replace(SIGNES, "").replace(/\s+/g, " ").trim().toLowerCase();
}

export interface Filtres {
  texte: string;
  aire: string;
  ile: string;
  type: string;
  support: string;
  technique: string;
  /** Langue du nom (« marquisien »…), depuis un badge de la fiche. */
  langue?: string;
  bibliotheque: "" | "publique" | "mienne";
}

export const FILTRES_VIDES: Filtres = { texte: "", aire: "", ile: "", type: "", support: "", technique: "", bibliotheque: "" };

export function texteIndexe(m: Motif): string {
  const dires = m.dires.map((d) => `${d.texte} ${d.original ?? ""}`).join(" ");
  return normaliser([m.nom, m.graphieActuelle ?? "", ...m.autresNoms, dires, m.ile ?? "", m.releve?.contexte ?? ""].join(" "));
}

export function correspond(m: Motif, f: Filtres): boolean {
  if (f.aire && m.aire !== f.aire) return false;
  if (f.ile && (m.ile ?? "") !== f.ile) return false;
  if (f.type && m.type !== f.type) return false;
  if (f.support && !m.supports.includes(f.support as Motif["supports"][number])) return false;
  if (f.technique && !(m.techniques ?? []).includes(f.technique as NonNullable<Motif["techniques"]>[number])) return false;
  if (f.langue && (m.sansNom || m.langue !== f.langue)) return false;
  if (f.bibliotheque === "publique" && m.personnel) return false;
  if (f.bibliotheque === "mienne" && !m.personnel) return false;
  const q = normaliser(f.texte);
  if (!q) return true;
  // Un numéro seul (« 412 », « n° 412 », « #412 ») trouve le motif de ce numéro (sans exclure les autres résultats du texte, par ex. une année) ; « perso 3 », le motif personnel n° 3.
  const numero = /^(perso )?(?:n ?o? ?|#)?(\d+)$/.exec(q.replace(/[°º]/g, ""));
  if (numero && m.num === Number(numero[2]) && !!m.personnel === !!numero[1]) return true;
  const index = texteIndexe(m);
  return q.split(" ").every((mot) => index.includes(mot));
}

export function filtrer(motifs: Motif[], f: Filtres): Motif[] {
  return motifs.filter((m) => correspond(m, f));
}

export function filtresActifs(f: Filtres): number {
  return [f.texte.trim(), f.aire, f.ile, f.type, f.support, f.technique, f.langue, f.bibliotheque].filter(Boolean).length;
}
