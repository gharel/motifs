// Niveaux de profondeur (spec 013) : masque basse résolution (0 à 3), codage compact, zones vectorielles.

import type { Commande } from "./chemin";

/** Codage par plages (valeur, longueur ≤ 255), puis base 64. */
export function coderMasque(m: Uint8Array): string {
  const octets: number[] = [];
  let i = 0;
  while (i < m.length) {
    const v = m[i];
    let n = 1;
    while (i + n < m.length && m[i + n] === v && n < 255) n++;
    octets.push(v, n);
    i += n;
  }
  let s = "";
  for (let k = 0; k < octets.length; k += 0x8000) s += String.fromCharCode(...octets.slice(k, k + 0x8000));
  return btoa(s);
}

export function decoderMasque(texte: string, taille: number): Uint8Array {
  const m = new Uint8Array(taille);
  let brut = "";
  try {
    brut = atob(texte);
  } catch {
    return m;
  }
  let j = 0;
  for (let k = 0; k + 1 < brut.length && j < taille; k += 2) {
    const v = Math.min(3, brut.charCodeAt(k));
    const n = brut.charCodeAt(k + 1);
    m.fill(v, j, Math.min(taille, j + n));
    j += n;
  }
  return m;
}

/**
 * Zones d’un niveau, en rectangles sans chevauchement (plages par ligne, fusionnées d’une ligne à l’autre),
 * dans le repère du dessin (mm). Les hachures sont découpées par ces zones, la marche d’escalier ne se voit pas.
 */
export function zonesDeMasque(m: Uint8Array, l: number, h: number, largeurMm: number, hauteurMm: number): { niveau: 1 | 2 | 3; cmds: Commande[] }[] {
  const sx = largeurMm / l, sy = hauteurMm / h;
  const zones: { niveau: 1 | 2 | 3; cmds: Commande[] }[] = [];
  for (const niveau of [1, 2, 3] as const) {
    const cmds: Commande[] = [];
    // Plages ouvertes : clé "debut-fin" → ligne de départ.
    let ouvertes = new Map<string, number>();
    const fermer = (cle: string, y0: number, y1: number) => {
      const [a, b] = cle.split("-").map(Number);
      cmds.push({ t: "M", x: a * sx, y: y0 * sy }, { t: "L", x: b * sx, y: y0 * sy }, { t: "L", x: b * sx, y: y1 * sy }, { t: "L", x: a * sx, y: y1 * sy }, { t: "Z" });
    };
    for (let y = 0; y <= h; y++) {
      const plages = new Set<string>();
      if (y < h) {
        let x = 0;
        while (x < l) {
          if (m[y * l + x] !== niveau) {
            x++;
            continue;
          }
          const a = x;
          while (x < l && m[y * l + x] === niveau) x++;
          plages.add(`${a}-${x}`);
        }
      }
      const suivantes = new Map<string, number>();
      for (const [cle, y0] of ouvertes) {
        if (plages.has(cle)) suivantes.set(cle, y0);
        else fermer(cle, y0, y);
      }
      for (const cle of plages) if (!suivantes.has(cle)) suivantes.set(cle, y);
      ouvertes = suivantes;
    }
    if (cmds.length) zones.push({ niveau, cmds });
  }
  return zones;
}

/** Taille du masque pour un dessin : 600 px au plus sur le grand côté. */
export function tailleMasque(largeurMm: number, hauteurMm: number, max = 600): { l: number; h: number } {
  const k = max / Math.max(largeurMm, hauteurMm);
  return { l: Math.max(1, Math.round(largeurMm * k)), h: Math.max(1, Math.round(hauteurMm * k)) };
}
