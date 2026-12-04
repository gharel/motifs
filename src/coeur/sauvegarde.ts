// Fichier de sauvegarde `.motifs.json` (spec 001) : format 1, photos incluses en base 64.
// Un fichier invalide est refusé avec une raison, sans rien écraser.

import { analyser } from "./chemin";

export const FORMAT = 1;

export interface PhotoSauvee {
  id: string;
  date: string;
  type: string;
  legende?: string;
  /** Adresse de données (data:image/webp;base64,…) */
  donnees: string;
}

export interface FichierSauvegarde {
  format: number;
  application: "motifs";
  date: string;
  mesMotifs: unknown[];
  frises: unknown[];
  pieces: unknown[];
  photos: PhotoSauvee[];
  profondeurs: unknown[];
  reglages: Record<string, unknown>;
}

export type Verification = { ok: true; fichier: FichierSauvegarde } | { ok: false; raison: string };

const estObjet = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const texte = (v: unknown) => typeof v === "string" && v.length > 0;

export function verifier(brut: unknown): Verification {
  if (!estObjet(brut)) return { ok: false, raison: "Ce fichier n’est pas une sauvegarde de Motifs." };
  if (brut.application !== "motifs") return { ok: false, raison: "Ce fichier ne vient pas de Motifs." };
  if (typeof brut.format !== "number") return { ok: false, raison: "Le numéro de format manque." };
  if (brut.format > FORMAT) return { ok: false, raison: `Ce fichier vient d’une version plus récente de Motifs (format ${brut.format}). Mettez l’appli à jour, puis réessayez.` };
  if (brut.format < 1) return { ok: false, raison: `Format ${brut.format} inconnu.` };
  for (const cle of ["mesMotifs", "frises", "pieces", "photos"] as const)
    if (!Array.isArray(brut[cle])) return { ok: false, raison: `La partie « ${cle} » manque ou est abîmée.` };
  const mesMotifs = brut.mesMotifs as unknown[];
  for (const [i, m] of mesMotifs.entries()) {
    if (!estObjet(m) || !texte(m.id) || !texte(m.nom) || !estObjet(m.trace) || typeof m.trace.d !== "string")
      return { ok: false, raison: `Le motif personnel n° ${i + 1} est incomplet.` };
    try {
      analyser(m.trace.d);
    } catch {
      return { ok: false, raison: `Le tracé du motif « ${m.nom} » est abîmé.` };
    }
  }
  for (const [i, f] of (brut.frises as unknown[]).entries())
    if (!estObjet(f) || !texte(f.id) || !Array.isArray(f.sequence)) return { ok: false, raison: `La frise n° ${i + 1} est incomplète.` };
  for (const [i, p] of (brut.pieces as unknown[]).entries())
    if (!estObjet(p) || !texte(p.id) || typeof p.nom !== "string") return { ok: false, raison: `La pièce n° ${i + 1} du carnet est incomplète.` };
  for (const [i, p] of (brut.photos as unknown[]).entries())
    if (!estObjet(p) || !texte(p.id) || typeof p.donnees !== "string" || !p.donnees.startsWith("data:image/"))
      return { ok: false, raison: `La photo n° ${i + 1} est abîmée.` };
  const fichier: FichierSauvegarde = {
    format: brut.format,
    application: "motifs",
    date: typeof brut.date === "string" ? brut.date : "",
    mesMotifs,
    frises: brut.frises as unknown[],
    pieces: brut.pieces as unknown[],
    photos: brut.photos as PhotoSauvee[],
    profondeurs: Array.isArray(brut.profondeurs) ? brut.profondeurs : [],
    reglages: estObjet(brut.reglages) ? brut.reglages : {},
  };
  return { ok: true, fichier };
}

export function lireTexte(contenu: string): Verification {
  try {
    return verifier(JSON.parse(contenu));
  } catch {
    return { ok: false, raison: "Ce fichier n’est pas lisible (JSON invalide)." };
  }
}

export function nomFichier(date = new Date()): string {
  const j = date.toISOString().slice(0, 10);
  return `sauvegarde-${j}.motifs.json`;
}
