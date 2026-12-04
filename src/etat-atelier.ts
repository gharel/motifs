// Frise en cours dans l’atelier : gardée sur l’appareil, partagée entre la fiche, l’atelier et le carnet.

import { OPTIONS_PAR_DEFAUT } from "./coeur/frise";
import { ecrireReglage, reglage } from "./stockage";
import type { Frise } from "./types";

export type FriseCourante = Omit<Frise, "id" | "nom" | "modifie" | "piece"> & { id: string | null; nom: string };

export const FRISE_VIDE: FriseCourante = {
  id: null,
  nom: "",
  sequence: [],
  hauteur: OPTIONS_PAR_DEFAUT.hauteur,
  espacement: OPTIONS_PAR_DEFAUT.espacement,
  mode: "repetitions",
  repetitions: OPTIONS_PAR_DEFAUT.repetitions,
  longueur: 300,
  symetrie: OPTIONS_PAR_DEFAUT.symetrie,
  filets: OPTIONS_PAR_DEFAUT.filets,
  epaisseurFilet: OPTIONS_PAR_DEFAUT.epaisseurFilet,
  ecartFilet: OPTIONS_PAR_DEFAUT.ecartFilet,
  negatif: false,
};

export function friseCourante(): FriseCourante {
  return { ...FRISE_VIDE, ...reglage<Partial<FriseCourante>>("atelier", {}) };
}

export function ecrireFriseCourante(f: FriseCourante): void {
  ecrireReglage("atelier", f);
}

export const MAX_SEQUENCE = 6;

/** Ajoute un motif à la frise en cours ; rend false si la séquence est pleine. */
export function ajouterALaFrise(id: string): boolean {
  const f = friseCourante();
  if (f.sequence.length >= MAX_SEQUENCE) return false;
  f.sequence = [...f.sequence, id];
  ecrireFriseCourante(f);
  return true;
}
