// Enroulement d’une frise sur une pièce (spec 006) : cylindre, cône tronqué, profil mesuré.
// Mesures en millimètres, angles en radians.

export type Ajustement = "espacement" | "echelle";

export interface ResultatCylindre {
  circonference: number;
  repetitions: number;
  /** Espacement à appliquer si l’on ajuste l’espacement. */
  espacement: number;
  /** Facteur d’échelle si l’on ajuste l’échelle (la hauteur de bande change aussi). */
  echelle: number;
  /** Écart entre la frise d’origine et la circonférence, en mm et en %. */
  ecart: number;
  ecartPourcent: number;
}

/**
 * Cylindre : nombre entier de passages le plus proche de la circonférence. Avec une symétrie
 * alternée, le nombre total d’éléments doit être pair pour que la jointure alterne aussi.
 * @param largeurs somme des largeurs des motifs d’un passage (sans espacement)
 * @param espacement espacement voulu entre deux motifs
 * @param parPassage nombre de motifs dans un passage
 */
export function cylindre(diametre: number, largeurs: number, espacement: number, parPassage: number, alterne: boolean): ResultatCylindre {
  const circonference = Math.PI * diametre;
  const module = largeurs + parPassage * espacement;
  const valide = (k: number) => k >= 1 && (!alterne || (k * parPassage) % 2 === 0);
  const brut = circonference / module;
  let k = Math.max(1, Math.round(brut));
  if (!valide(k)) {
    const bas = Math.floor(brut), haut = Math.ceil(brut);
    const candidats = [bas - 1, bas, haut, haut + 1, k + 1, k - 1].filter(valide);
    k = candidats.sort((a, b) => Math.abs(a - brut) - Math.abs(b - brut))[0] ?? 2;
  }
  // L’espacement ne peut pas devenir négatif : on retire un passage si besoin.
  while (k > 1 && k * largeurs > circonference && valide(k - (alterne && parPassage % 2 ? 2 : 1))) k -= alterne && parPassage % 2 ? 2 : 1;
  const espacementAjuste = Math.max(0, (circonference - k * largeurs) / (k * parPassage));
  const longueurOrigine = k * module;
  return {
    circonference,
    repetitions: k,
    espacement: espacementAjuste,
    echelle: circonference / longueurOrigine,
    ecart: circonference - longueurOrigine,
    ecartPourcent: ((circonference - longueurOrigine) / longueurOrigine) * 100,
  };
}

export interface Secteur {
  /** Diamètres en haut et en bas de la bande. */
  dHaut: number;
  dBas: number;
  /** Hauteur de la bande mesurée le long de l’axe de la pièce. */
  hauteur: number;
  /** Génératrice : hauteur mesurée le long de la surface. */
  generatrice: number;
  /** Rayons du secteur d’anneau (petit et grand) ; Infinity pour un cylindre. */
  rPetit: number;
  rGrand: number;
  /** Angle du secteur ; 0 pour un cylindre (bande droite). */
  angle: number;
  /** La grande base est-elle en bas de la pièce ? */
  grandEnBas: boolean;
}

/**
 * Développé d’un cône tronqué : génératrice g = √(h² + ((D − d) / 2)²), grand rayon R = g·D / (D − d),
 * petit rayon r = R − g, angle θ = π·D / R. L’arc extérieur mesure π·D, l’intérieur π·d.
 */
export function cone(dHaut: number, dBas: number, hauteur: number): Secteur {
  const D = Math.max(dHaut, dBas), d = Math.min(dHaut, dBas);
  const generatrice = Math.hypot(hauteur, (D - d) / 2);
  if (D - d < 1e-6) return { dHaut, dBas, hauteur, generatrice, rPetit: Infinity, rGrand: Infinity, angle: 0, grandEnBas: true };
  const rGrand = (generatrice * D) / (D - d);
  return { dHaut, dBas, hauteur, generatrice, rPetit: rGrand - generatrice, rGrand, angle: (Math.PI * D) / rGrand, grandEnBas: dBas >= dHaut };
}

/**
 * Projette un point de la frise (x le long de la bande, y de 0 en haut à H en bas) sur le développé :
 * le haut de la frise suit le haut de la pièce. Origine au sommet du cône, secteur centré sur l’axe
 * vertical, ouvert vers le bas : un point d’angle a et de rayon r est en (r·sin a, r·cos a).
 * Pour un cylindre, la bande reste droite (y étiré à la génératrice).
 */
export function projeteur(s: Secteur, longueurFrise: number, hauteurFrise: number): (x: number, y: number) => [number, number] {
  const k = s.generatrice / hauteurFrise;
  if (!Number.isFinite(s.rGrand)) return (x, y) => [(x / longueurFrise) * Math.PI * s.dBas, y * k];
  return (x, y) => {
    const a = (x / longueurFrise - 0.5) * s.angle;
    const r = s.grandEnBas ? s.rPetit + y * k : s.rGrand - y * k;
    // Grande base en haut : on retourne la figure pour garder le haut de la frise en haut.
    return s.grandEnBas ? [r * Math.sin(a), r * Math.cos(a)] : [r * Math.sin(a), s.rGrand - r * Math.cos(a)];
  };
}

/** Boîte englobante du secteur projeté (pour cadrer l’aperçu et le gabarit). */
export function boiteSecteur(s: Secteur): { x: number; y: number; l: number; h: number } {
  if (!Number.isFinite(s.rGrand)) return { x: 0, y: 0, l: Math.PI * s.dBas, h: s.generatrice };
  const pts: [number, number][] = [];
  const p = projeteur(s, 1, 1);
  for (let i = 0; i <= 64; i++) {
    pts.push(p(i / 64, 0), p(i / 64, 1));
  }
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, l: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

export interface Mesure {
  /** Hauteur depuis la base de la zone mesurée, en mm (croissante vers le haut de la pièce). */
  hauteur: number;
  diametre: number;
}

/** Profil mesuré : bandes coniques successives entre deux mesures, de haut en bas. */
export function profil(mesures: Mesure[]): Secteur[] {
  const triees = [...mesures].filter((m) => m.diametre > 0).sort((a, b) => b.hauteur - a.hauteur);
  const bandes: Secteur[] = [];
  for (let i = 0; i + 1 < triees.length; i++) {
    const haut = triees[i], bas = triees[i + 1];
    const h = haut.hauteur - bas.hauteur;
    if (h > 0) bandes.push(cone(haut.diametre, bas.diametre, h));
  }
  return bandes;
}

/** Longueur d’arc d’un secteur au rayon donné (vérifie la fermeture de la jointure). */
export function arc(s: Secteur, haut: boolean): number {
  if (!Number.isFinite(s.rGrand)) return Math.PI * s.dBas;
  const r = haut === s.grandEnBas ? s.rPetit : s.rGrand;
  return r * s.angle;
}
