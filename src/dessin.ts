// Dessins à l’échelle en millimètres, communs à l’aperçu, au gabarit (PDF, SVG, PNG) et au calque :
// un motif seul, une frise, ou une frise enroulée (cylindre, cône, profil mesuré).

import { analyser, aplatir, boite, deformer, transformer, versSvg, type Commande, type Matrice, type Polyligne } from "./coeur/chemin";
import { cone, cylindre, profil, projeteur, type Mesure, type Secteur } from "./coeur/enroulement";
import { composer, largeurA, margeFilets, pourLongueur, type FriseComposee, type MotifAPlacer, type OptionsFrise } from "./coeur/frise";
import { motif, referenceReleve, vbDe, AIRES } from "./corpus";
import type { FriseCourante } from "./etat-atelier";
import type { Motif } from "./types";
import type { Dessin, Forme, Trait } from "./coeur/types-dessin";

export type { Dessin, Forme, Trait };

const cache = new Map<string, Commande[]>();
export function commandesDe(m: Motif): Commande[] {
  let c = cache.get(m.id + m.trace.d.length);
  if (!c) {
    c = analyser(m.trace.d);
    cache.set(m.id + m.trace.d.length, c);
  }
  return c;
}

export function aPlacer(m: Motif): MotifAPlacer {
  return { id: m.id, vb: vbDe(m) };
}

/** Un motif seul, à la hauteur voulue (mm). */
export function dessinMotif(m: Motif, hauteur: number): Dessin {
  const vb = vbDe(m);
  const s = hauteur / vb.h;
  const mat: Matrice = [s, 0, 0, s, -vb.x * s, -vb.y * s];
  return { largeur: vb.l * s, hauteur, formes: [{ cmds: transformer(commandesDe(m), mat), regle: m.trace.remplissage, couleur: "encre" }], traits: [], motifs: [m.id], titre: m.nom };
}

export function optionsDe(f: FriseCourante): OptionsFrise {
  return { hauteur: f.hauteur, espacement: f.espacement, repetitions: f.repetitions, symetrie: f.symetrie, filets: f.filets, epaisseurFilet: f.epaisseurFilet, ecartFilet: f.ecartFilet };
}

export function sequenceDe(f: FriseCourante): Motif[] {
  return f.sequence.map((id) => motif(id)).filter((m): m is Motif => !!m);
}

/** Options effectives (mode « longueur voulue » résolu en passages et espacement). */
export function optionsEffectives(f: FriseCourante): OptionsFrise {
  const o = optionsDe(f);
  if (f.mode === "longueur") {
    const r = pourLongueur(sequenceDe(f).map(aPlacer), o, f.longueur);
    if (r) return { ...o, repetitions: r.repetitions, espacement: r.espacement };
  }
  return o;
}

export function rectangle(x: number, y: number, l: number, h: number): Commande[] {
  return [{ t: "M", x, y }, { t: "L", x: x + l, y }, { t: "L", x: x + l, y: y + h }, { t: "L", x, y: y + h }, { t: "Z" }];
}

/** Formes de la frise composée (motifs, filets, fond si négatif), à plat. */
export function formesFrise(seq: Motif[], c: FriseComposee, negatif: boolean): Forme[] {
  const encre = negatif ? "papier" : "encre";
  const formes: Forme[] = [];
  if (negatif) formes.push({ cmds: rectangle(0, 0, c.longueur, c.hauteur), regle: "nonzero", couleur: "encre", fond: true });
  for (const p of c.placements) {
    const m = seq.find((x) => x.id === p.id)!;
    formes.push({ cmds: transformer(commandesDe(m), p.matrice), regle: m.trace.remplissage, couleur: encre });
  }
  for (const f of c.filets) formes.push({ cmds: rectangle(0, f.y, c.longueur, f.epaisseur), regle: "nonzero", couleur: encre });
  return formes;
}

export function composerFrise(f: FriseCourante, options?: Partial<OptionsFrise>): { seq: Motif[]; c: FriseComposee } {
  const seq = sequenceDe(f);
  const c = composer(seq.map(aPlacer), { ...optionsEffectives(f), ...options });
  return { seq, c };
}

/** La frise à plat. */
export function dessinFrise(f: FriseCourante): Dessin {
  const { seq, c } = composerFrise(f);
  return { largeur: c.longueur, hauteur: c.hauteur, formes: formesFrise(seq, c, f.negatif), traits: [], motifs: seq.map((m) => m.id), titre: f.nom || "Frise" };
}

// ---------- Enroulement ----------

export type FormePiece = "cylindre" | "cone" | "profil";

export interface Enroulement {
  forme: FormePiece;
  /** Cylindre : diamètre ou circonférence mesurée. */
  saisie: "diametre" | "circonference";
  diametre: number;
  circonference: number;
  ajustement: "espacement" | "echelle";
  dHaut: number;
  dBas: number;
  hauteurBande: number;
  mesures: Mesure[];
  /** Frise posée sur une pièce ronde (étape 3 de l’atelier) ; sinon elle reste à plat. */
  posee: boolean;
}

export const ENROULEMENT_PAR_DEFAUT: Enroulement = {
  forme: "cylindre",
  saisie: "diametre",
  diametre: 100,
  circonference: 314,
  ajustement: "espacement",
  dHaut: 90,
  dBas: 130,
  hauteurBande: 40,
  mesures: [
    { hauteur: 0, diametre: 140 },
    { hauteur: 40, diametre: 120 },
    { hauteur: 80, diametre: 100 },
  ],
  posee: false,
};

export interface ResultatEnroulement {
  dessin: Dessin;
  /** Mesures à afficher : [valeur, libellé]. */
  mesures: [string, string][];
  repetitions: number;
  secteurs: Secteur[];
  /** Cylindre : l’écart à la jointure et sa correction, dits en clair. */
  phrase?: string;
  /** Frise effectivement enroulée (pour l’aperçu 3D). */
  frise: { seq: Motif[]; c: FriseComposee };
}

const alterne = (f: FriseCourante) => f.symetrie !== "translation";

/** Polygones fermés (anneaux) d’une forme, aplatis. */
export function anneaux(cmds: Commande[]): Polyligne[] {
  return aplatir(cmds, 0.15);
}

/** Découpe un anneau par une bande horizontale y ∈ [y0, y1] (Sutherland-Hodgman, deux côtés). */
export function couperBande(anneau: Polyligne, y0: number, y1: number): Polyligne {
  const couper = (pts: Polyligne, garder: (y: number) => boolean, limite: number): Polyligne => {
    const sortie: Polyligne = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const ia = garder(a[1]), ib = garder(b[1]);
      if (ia) sortie.push(a);
      if (ia !== ib) {
        const t = (limite - a[1]) / (b[1] - a[1]);
        sortie.push([a[0] + (b[0] - a[0]) * t, limite]);
      }
    }
    return sortie;
  };
  return couper(couper(anneau, (y) => y >= y0, y0), (y) => y <= y1, y1);
}

export function versCommandes(anneau: Polyligne): Commande[] {
  const c: Commande[] = anneau.map(([x, y], i) => ({ t: i ? "L" : "M", x, y }) as Commande);
  c.push({ t: "Z" });
  return c;
}

/** Trait d’un secteur d’anneau (contour de découpe) projeté. */
export function contourSecteur(p: (x: number, y: number) => [number, number], L: number, y0: number, y1: number): Commande[] {
  const pts: Polyligne = [];
  const n = 96;
  for (let i = 0; i <= n; i++) pts.push(p((L * i) / n, y0));
  for (let i = n; i >= 0; i--) pts.push(p((L * i) / n, y1));
  return versCommandes(pts);
}

function decaler(cmds: Commande[], dx: number, dy: number): Commande[] {
  return transformer(cmds, [1, 0, 0, 1, dx, dy]);
}

export function enrouler(f: FriseCourante, e: Enroulement): ResultatEnroulement | null {
  const seq = sequenceDe(f);
  if (!seq.length) return null;
  const o = optionsDe(f);
  const hu = Math.max(1, o.hauteur - 2 * margeFilets(o));
  const largeurs = seq.reduce((t, m) => t + largeurA(aPlacer(m), hu), 0);
  const nb = (v: number, d = 1) => v.toLocaleString("fr-FR", { maximumFractionDigits: d });
  const NBSP = " ";

  if (e.forme === "cylindre") {
    const d = e.saisie === "diametre" ? e.diametre : e.circonference / Math.PI;
    if (!(d > 0)) return null;
    const r = cylindre(d, largeurs, o.espacement, seq.length, alterne(f));
    const opts: OptionsFrise =
      e.ajustement === "echelle"
        ? { ...o, repetitions: r.repetitions, hauteur: o.hauteur * r.echelle, espacement: o.espacement * r.echelle, epaisseurFilet: o.epaisseurFilet * r.echelle, ecartFilet: o.ecartFilet * r.echelle }
        : { ...o, repetitions: r.repetitions, espacement: r.espacement };
    const c = composer(seq.map(aPlacer), opts);
    const formes = formesFrise(seq, c, f.negatif);
    const traits: Trait[] = [
      { cmds: rectangle(0, 0, c.longueur, c.hauteur), epaisseur: 0.3, repere: true },
      { cmds: [{ t: "M", x: 0, y: -3 }, { t: "L", x: 0, y: c.hauteur + 3 }], epaisseur: 0.4, tirets: [2, 1.5], repere: true },
    ];
    const mesures: [string, string][] = [
      [`${nb(r.circonference)}${NBSP}mm`, "Circonférence"],
      [`${r.repetitions} passage${r.repetitions > 1 ? "s" : ""}`, "Tombent juste"],
      e.ajustement === "echelle" ? [`${nb((r.echelle - 1) * 100)}${NBSP}%`, `Échelle (hauteur ${nb(opts.hauteur)}${NBSP}mm)`] : [`${nb(r.espacement)}${NBSP}mm`, "Espacement ajusté"],
      [`${r.ecart >= 0 ? "+" : "−"}${nb(Math.abs(r.ecart))}${NBSP}mm (${nb(Math.abs(r.ecartPourcent))}${NBSP}%)`, "Écart à corriger"],
    ];
    const ecartAbs = Math.abs(r.ecart);
    const constat = ecartAbs < 0.05 ? "La frise tombe juste à la jointure" : r.ecart > 0 ? `Il manque ${nb(ecartAbs)}${NBSP}mm pour fermer la jointure` : `La frise dépasse de ${nb(ecartAbs)}${NBSP}mm à la jointure`;
    const correction = ecartAbs < 0.05 ? "." : e.ajustement === "echelle" ? ` : la frise passe à ${nb(r.echelle * 100)}${NBSP}% (hauteur ${nb(opts.hauteur)}${NBSP}mm).` : ` : l’espacement passe de ${nb(o.espacement)} à ${nb(r.espacement)}${NBSP}mm.`;
    const phrase = `${constat} avec ${r.repetitions} passage${r.repetitions > 1 ? "s" : ""}${correction}`;
    return { phrase, dessin: { largeur: c.longueur, hauteur: c.hauteur, formes, traits, motifs: seq.map((m) => m.id), titre: `${f.nom || "Frise"} sur cylindre de ${nb(d)}${NBSP}mm` }, mesures, repetitions: r.repetitions, secteurs: [cone(d, d, c.hauteur)], frise: { seq, c } };
  }

  // Cône et profil : une ou plusieurs bandes coniques, la frise répartie sur toute la hauteur.
  const bandes = e.forme === "cone" ? [cone(e.dHaut, e.dBas, e.hauteurBande)] : profil(e.mesures);
  if (!bandes.length || bandes.some((b) => !(b.dHaut > 0 && b.dBas > 0 && b.hauteur > 0))) return null;
  const hauteurTotale = bandes.reduce((t, b) => t + b.hauteur, 0);
  // Diamètre moyen pondéré par la hauteur : la frise tombe juste à mi-hauteur.
  const dMoyen = bandes.reduce((t, b) => t + ((b.dHaut + b.dBas) / 2) * b.hauteur, 0) / hauteurTotale;
  const r = cylindre(dMoyen, (largeurs * hauteurTotale) / o.hauteur, (o.espacement * hauteurTotale) / o.hauteur, seq.length, alterne(f));
  // La frise est mise à la hauteur de la zone (le long de l’axe), puis chaque bande l’étire le long de la pente.
  const k = hauteurTotale / o.hauteur;
  const opts: OptionsFrise = { ...o, hauteur: hauteurTotale, repetitions: r.repetitions, espacement: r.espacement, epaisseurFilet: o.epaisseurFilet * k, ecartFilet: o.ecartFilet * k };
  const c = composer(seq.map(aPlacer), opts);
  const plates = formesFrise(seq, c, f.negatif);
  const formes: Forme[] = [];
  const traits: Trait[] = [];
  let y0 = 0, decalageY = 0, largeurMax = 0;
  const morceaux: { formes: Forme[]; traits: Trait[]; bx: number; by: number; bl: number; bh: number }[] = [];
  for (const b of bandes) {
    const y1 = y0 + b.hauteur;
    // Projecteur local : la tranche [y0, y1] de la frise devient la bande b (haut de tranche = haut de bande).
    const p = projeteur(b, c.longueur, b.hauteur);
    const proj = (x: number, y: number) => p(x, y - y0);
    const fs: Forme[] = [];
    for (const forme of plates) {
      const anneauxCoupes = anneaux(forme.cmds)
        .map((a) => couperBande(a, y0, y1))
        .filter((a) => a.length > 2);
      if (!anneauxCoupes.length) continue;
      const cmds = deformer(anneauxCoupes.flatMap(versCommandes), proj, 1.5, 0.15);
      fs.push({ ...forme, cmds });
    }
    const contour = contourSecteur(proj, c.longueur, y0, y1);
    const ts: Trait[] = [{ cmds: contour, epaisseur: 0.3, repere: true }];
    const [ax, ay] = proj(0, y0), [bx, by] = proj(0, y1);
    ts.push({ cmds: [{ t: "M", x: ax, y: ay }, { t: "L", x: bx, y: by }], epaisseur: 0.4, tirets: [2, 1.5], repere: true });
    const bt = boite([...contour, ...fs.flatMap((x) => x.cmds)]);
    morceaux.push({ formes: fs, traits: ts, bx: bt.x, by: bt.y, bl: bt.l, bh: bt.h });
    largeurMax = Math.max(largeurMax, bt.l);
    y0 = y1;
  }
  // Les bandes sont posées l’une sous l’autre, centrées, avec 12 mm entre elles.
  for (const m of morceaux) {
    const dx = (largeurMax - m.bl) / 2 - m.bx, dy = decalageY - m.by;
    for (const f2 of m.formes) formes.push({ ...f2, cmds: decaler(f2.cmds, dx, dy) });
    for (const t of m.traits) traits.push({ ...t, cmds: decaler(t.cmds, dx, dy) });
    decalageY += m.bh + 12;
  }
  const mesures: [string, string][] = [];
  if (e.forme === "cone") {
    const s = bandes[0];
    mesures.push([`${nb(s.rPetit)} / ${nb(s.rGrand)}${NBSP}mm`, "Rayons intérieur et extérieur"], [`${nb((s.angle * 180) / Math.PI)}${NBSP}°`, "Angle du secteur"], [`${nb(s.generatrice)}${NBSP}mm`, "Hauteur le long de la pente"]);
  } else {
    mesures.push([`${bandes.length} bande${bandes.length > 1 ? "s" : ""}`, "Raccordées l’une à l’autre"], [`${nb(hauteurTotale)}${NBSP}mm`, "Hauteur mesurée"]);
  }
  mesures.push([`${r.repetitions} passage${r.repetitions > 1 ? "s" : ""}`, "Tombent juste à mi-hauteur"]);
  return {
    dessin: { largeur: largeurMax, hauteur: Math.max(0, decalageY - 12), formes, traits, motifs: seq.map((m) => m.id), titre: `${f.nom || "Frise"} enroulée (${e.forme === "cone" ? "cône" : "profil mesuré"})` },
    mesures,
    repetitions: r.repetitions,
    secteurs: bandes,
    frise: { seq, c },
  };
}

// ---------- Rendu SVG ----------

export interface OptionsSvg {
  /** Taille réelle (width/height en mm) pour l’export. */
  reel?: boolean;
  /** Couleurs d’écran (variables CSS) ou d’impression (noir et blanc). */
  ecran?: boolean;
  contour?: number | null;
  marge?: number;
  attributs?: string;
}

export function svgDessin(d: Dessin, o: OptionsSvg = {}): string {
  const m = o.marge ?? 0;
  const encre = o.ecran ? "var(--encre)" : "#000";
  const papier = o.ecran ? "var(--papier)" : "#fff";
  const repere = o.ecran ? "var(--primary)" : "#888";
  const taille = o.reel ? ` width="${(d.largeur + 2 * m).toFixed(2)}mm" height="${(d.hauteur + 2 * m).toFixed(2)}mm"` : "";
  const formes = d.formes
    .map((f) => {
      if (o.contour) return f.fond ? "" : `<path d="${versSvg(f.cmds)}" fill="none" stroke="${encre}" stroke-width="${o.contour}" stroke-linejoin="round"/>`;
      return `<path d="${versSvg(f.cmds)}" fill-rule="${f.regle}" fill="${f.couleur === "encre" ? encre : papier}"/>`;
    })
    .join("");
  const traits = d.traits
    .map((t) => `<path d="${versSvg(t.cmds)}" fill="none" stroke="${t.repere ? repere : encre}" stroke-width="${t.epaisseur}"${t.tirets ? ` stroke-dasharray="${t.tirets.join(" ")}"` : ""}/>`)
    .join("");
  // Profondeurs (013) : hachures inclinées, plus serrées pour les niveaux profonds (comme le PDF).
  let profondeurs = "";
  if (d.profondeurs?.length) {
    const ecart = [4, 2.5, 1.5];
    const motifsHachures = ecart
      .map((e, i) => `<pattern id="h${i + 1}" width="${e}" height="${e}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="${e}" stroke="#bf3319" stroke-width="0.3"/></pattern>`)
      .join("");
    profondeurs = `<defs>${motifsHachures}</defs>${d.profondeurs.map((z) => `<path d="${versSvg(z.cmds)}" fill="url(#h${z.niveau})"/>`).join("")}`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-m} ${-m} ${(d.largeur + 2 * m).toFixed(2)} ${(d.hauteur + 2 * m).toFixed(2)}"${taille} ${o.attributs ?? ""}>${formes}${profondeurs}${traits}</svg>`;
}

/** Ligne de pied : « pakiei · Marquises · Handy 1922, pl. XX, B, f ». */
export function piedDe(ids: string[]): string {
  const vus = [...new Set(ids)].map((id) => motif(id)).filter((m): m is Motif => !!m);
  return vus.map((m) => `${m.nom} · ${AIRES[m.aire].nom} · ${referenceReleve(m)}`).join(" ; ");
}
