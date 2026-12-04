// Petites fonctions pures : calibrage de l’écran (008), heures du carnet (010),
// répétition espacée (016), lien de partage d’une frise (018).

import type { Seance, Symetrie } from "../types";

// ---------- Calibrage (carte ISO/CEI 7810 ID-1 : 85,60 × 53,98 mm) ----------

export const CARTE = { l: 85.6, h: 53.98 };

export function pxParMm(largeurCartePx: number): number {
  return largeurCartePx / CARTE.l;
}

export function mmVersPx(mm: number, largeurCartePx: number): number {
  return mm * pxParMm(largeurCartePx);
}

// ---------- Heures ----------

export function totalMinutes(seances: Seance[]): number {
  return seances.reduce((t, s) => t + Math.max(0, Math.round(s.minutes)), 0);
}

const NBSP = " ";

export function duree(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  const h = Math.floor(m / 60), r = m % 60;
  if (!h) return `${r}${NBSP}min`;
  return r ? `${h}${NBSP}h${NBSP}${String(r).padStart(2, "0")}` : `${h}${NBSP}h`;
}

/** « 1 h 30 », « 1h30 », « 90 », « 45 min », « 1,5 h » → minutes ; null si illisible. */
export function lireDuree(texte: string): number | null {
  const t = texte.trim().toLowerCase().replace(",", ".").replace(/\s+/g, "");
  if (!t) return null;
  let m = /^(\d+(?:\.\d+)?)h(\d{1,2})?(?:min)?$/.exec(t);
  if (m) return Math.round(Number(m[1]) * 60 + (m[2] ? Number(m[2]) : 0));
  m = /^(\d+)(?:min|mn|m)?$/.exec(t);
  if (m) return Number(m[1]);
  return null;
}

// ---------- Boîtes de Leitner ----------

export const INTERVALLES = [0, 1, 3, 7, 16]; // jours avant de revoir une carte, par boîte (1 à 5)

export interface EtatCarte {
  boite: number;
  prochaine: string; // AAAA-MM-JJ
}

export function jour(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function ajouterJours(iso: string, n: number): string {
  const [a, m, j] = iso.split("-").map(Number);
  return jour(new Date(a, m - 1, j + n));
}

export function repondre(etat: EtatCarte | undefined, su: boolean, aujourdhui: string): EtatCarte {
  // Une carte nouvelle sue d’emblée passe en boîte 2 : elle revient le lendemain.
  const boite = su ? Math.min(5, (etat?.boite ?? 1) + 1) : 1;
  return { boite, prochaine: ajouterJours(aujourdhui, su ? INTERVALLES[boite - 1] : 0) };
}

/** Cartes à revoir aujourd’hui : les dues d’abord (boîte la plus basse), puis les nouvelles. */
export function aReviser(ids: string[], etats: Record<string, EtatCarte>, aujourdhui: string, nouvellesMax = 10): string[] {
  const dues = ids.filter((id) => etats[id] && etats[id].prochaine <= aujourdhui).sort((a, b) => etats[a].boite - etats[b].boite);
  const nouvelles = ids.filter((id) => !etats[id]).slice(0, nouvellesMax);
  return [...dues, ...nouvelles];
}

// ---------- Lien de partage d’une frise ----------

export interface FrisePartagee {
  sequence: string[];
  hauteur: number;
  espacement: number;
  repetitions: number;
  symetrie: Symetrie;
  filets: 0 | 1 | 2;
  negatif: boolean;
}

const SYMETRIES: Symetrie[] = ["translation", "miroir", "retournement", "demi-tour"];

export function encoderFrise(f: FrisePartagee, estDuCorpus: (id: string) => boolean): { requete: string; retires: number } {
  const ids = f.sequence.filter(estDuCorpus);
  const p = new URLSearchParams();
  p.set("m", ids.join("."));
  p.set("h", String(Math.round(f.hauteur * 10) / 10));
  p.set("e", String(Math.round(f.espacement * 10) / 10));
  p.set("r", String(f.repetitions));
  p.set("s", f.symetrie);
  p.set("f", String(f.filets));
  if (f.negatif) p.set("n", "1");
  return { requete: p.toString(), retires: f.sequence.length - ids.length };
}

export function decoderFrise(requete: string, estDuCorpus: (id: string) => boolean): FrisePartagee | null {
  const p = new URLSearchParams(requete);
  const sequence = (p.get("m") ?? "").split(".").filter((id) => id && estDuCorpus(id)).slice(0, 6);
  if (!sequence.length) return null;
  const nombre = (cle: string, def: number, min: number, max: number) => {
    const v = Number(p.get(cle));
    return Number.isFinite(v) && p.has(cle) ? Math.min(max, Math.max(min, v)) : def;
  };
  const s = p.get("s") as Symetrie;
  return {
    sequence,
    hauteur: nombre("h", 40, 5, 1000),
    espacement: nombre("e", 4, 0, 200),
    repetitions: Math.round(nombre("r", 4, 1, 60)),
    symetrie: SYMETRIES.includes(s) ? s : "translation",
    filets: Math.round(nombre("f", 1, 0, 2)) as 0 | 1 | 2,
    negatif: p.get("n") === "1",
  };
}
