// Gabarit à l’échelle (spec 007) : mise à l’échelle d’un dessin, styles, découpage en feuilles,
// PDF avec plan d’assemblage, repères de collage, règle de 50 mm et pied de source.

import { boite, transformer, versPdf, type Commande } from "./chemin";
import { DocumentPdf, largeurTexte, type PagePdf } from "./pdf";
import { BANDE_PIED, FORMATS, MARGE, tuiler, type Format, type Orientation, type Tuilage } from "./tuilage";
import type { Dessin, Forme } from "./types-dessin";

export interface OptionsGabarit {
  format: Format;
  orientation: Orientation;
  recouvrement: number;
  style: "plein" | "contour";
  epaisseurContour: number;
  negatif: boolean;
  axes: boolean;
  /** Lignes de pied : source des motifs, avertissement éventuel. */
  pied: string;
  avertissement?: string;
  /** Espacement des hachures par niveau de profondeur (mm). */
  hachures?: [number, number, number];
}

export const HACHURES: [number, number, number] = [4, 2.5, 1.5];

/** Met un dessin à l’échelle k (et ajoute le fond du négatif d’un motif seul). */
export function mettreAEchelle(d: Dessin, k: number, negatif: boolean, margeNegatif = 5): Dessin {
  const m: [number, number, number, number, number, number] = [k, 0, 0, k, 0, 0];
  let formes: Forme[] = d.formes.map((f) => ({ ...f, cmds: transformer(f.cmds, m) }));
  let largeur = d.largeur * k, hauteur = d.hauteur * k;
  const dejaNegatif = formes.some((f) => f.fond);
  if (negatif && !dejaNegatif) {
    const t: [number, number, number, number, number, number] = [1, 0, 0, 1, margeNegatif, margeNegatif];
    formes = formes.map((f) => ({ ...f, cmds: transformer(f.cmds, t), couleur: f.couleur === "encre" ? "papier" : "encre" }));
    largeur += 2 * margeNegatif;
    hauteur += 2 * margeNegatif;
    formes.unshift({ cmds: rect(0, 0, largeur, hauteur), regle: "nonzero", couleur: "encre", fond: true });
    return {
      ...d,
      largeur,
      hauteur,
      formes,
      traits: d.traits.map((tr) => ({ ...tr, cmds: transformer(transformer(tr.cmds, m), t), epaisseur: tr.epaisseur })),
      profondeurs: d.profondeurs?.map((p) => ({ ...p, cmds: transformer(transformer(p.cmds, m), t) })),
    };
  }
  return { ...d, largeur, hauteur, formes, traits: d.traits.map((tr) => ({ ...tr, cmds: transformer(tr.cmds, m) })), profondeurs: d.profondeurs?.map((p) => ({ ...p, cmds: transformer(p.cmds, m) })) };
}

function rect(x: number, y: number, l: number, h: number): Commande[] {
  return [{ t: "M", x, y }, { t: "L", x: x + l, y }, { t: "L", x: x + l, y: y + h }, { t: "L", x, y: y + h }, { t: "Z" }];
}

/** Dessine le contenu (dans le repère du dessin) sur une page déjà transformée. */
function contenu(p: PagePdf, d: Dessin, o: OptionsGabarit): void {
  for (const f of d.formes) {
    const ops = versPdf(f.cmds);
    if (o.style === "contour") {
      if (f.fond) continue;
      p.gris(0, true).epaisseur(o.epaisseurContour).chemin(ops, "S");
    } else p.gris(f.couleur === "encre" ? 0 : 1).chemin(ops, f.regle === "evenodd" ? "f*" : "f");
  }
  // Niveaux de profondeur : hachures inclinées, plus serrées pour les niveaux profonds.
  if (d.profondeurs?.length) {
    const pas = o.hachures ?? HACHURES;
    for (const z of d.profondeurs) {
      const b = boite(z.cmds);
      if (!b.l || !b.h) continue;
      p.sauver().chemin(versPdf(z.cmds), "W* n");
      p.rgb(0.75, 0.2, 0.1, true).epaisseur(0.25);
      const e = pas[z.niveau - 1];
      const lignes: string[] = [];
      for (let c = b.x - b.h; c <= b.x + b.l; c += e) lignes.push(`${c.toFixed(2)} ${(b.y + b.h).toFixed(2)} m ${(c + b.h).toFixed(2)} ${b.y.toFixed(2)} l`);
      p.brut(...lignes, "S").restaurer();
    }
  }
  for (const t of d.traits) {
    p.gris(0.55, true).epaisseur(t.epaisseur);
    if (t.tirets) p.pointilles(t.tirets);
    p.chemin(versPdf(t.cmds), "S");
    if (t.tirets) p.pointilles([]);
  }
  if (o.axes) {
    const cx = d.largeur / 2, cy = d.hauteur / 2;
    p.rgb(0.1, 0.35, 0.75, true).epaisseur(0.2).pointilles([3, 2]);
    p.ligne(cx, -4, cx, d.hauteur + 4).ligne(-4, cy, d.largeur + 4, cy);
    p.pointilles([]).epaisseur(0.3).ligne(cx - 3, cy, cx + 3, cy).ligne(cx, cy - 3, cx, cy + 3);
  }
}

/** Coupe un texte trop long pour la largeur donnée (points de suspension). */
export function ajuster(texte: string, taille: number, largeur: number): string {
  if (largeurTexte(texte, taille) <= largeur) return texte;
  let t = texte;
  while (t.length > 1 && largeurTexte(`${t}…`, taille) > largeur) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

/** Coupe un texte en lignes qui tiennent dans la largeur donnée (aux espaces). */
export function couperLignes(texte: string, taille: number, largeur: number): string[] {
  const lignes: string[] = [];
  let ligne = "";
  for (const m of texte.split(" ")) {
    if (ligne && largeurTexte(`${ligne} ${m}`, taille) > largeur) {
      lignes.push(ligne);
      ligne = m;
    } else ligne = ligne ? `${ligne} ${m}` : m;
  }
  if (ligne) lignes.push(ligne);
  return lignes;
}

const SUITE = " (légende complète sur le plan d’assemblage)";

/** Règle de contrôle de 50 mm et sa consigne. */
function regle(p: PagePdf, x: number, y: number): void {
  p.gris(0, true).epaisseur(0.3).ligne(x, y, x + 50, y);
  for (let i = 0; i <= 50; i += 5) p.ligne(x + i, y, x + i, y - (i % 10 === 0 ? 3 : 1.6));
  p.gris(0).texte(x + 52, y - 0.2, 2.6, "50 mm", "gauche", true);
  p.texte(x + 64, y - 0.2, 2.4, "Imprimer à 100 % (taille réelle), puis vérifier cette règle.");
}

function pied(p: PagePdf, o: OptionsGabarit, gauche: string): void {
  const yRegle = p.hauteur - BANDE_PIED + 8;
  regle(p, MARGE, yRegle);
  const l = p.largeur - 2 * MARGE;
  // Une légende trop longue pour la feuille renvoie au plan d’assemblage, qui la donne en entier.
  const suite = gauche === "Plan d’assemblage" ? " (légende complète ci-dessus)" : SUITE;
  const legende = largeurTexte(o.pied, 2.4) <= l ? o.pied : `${ajuster(o.pied, 2.4, l - largeurTexte(suite, 2.4))}${suite}`;
  p.gris(0).texte(MARGE, yRegle + 5, 2.4, legende);
  p.gris(0.35).texte(MARGE, yRegle + 9, 2.2, ajuster(`${gauche} · Motifs, gharel.github.io/motifs · tracés CC BY 4.0`, 2.2, l));
}

function planAssemblage(doc: DocumentPdf, d: Dessin, t: Tuilage, o: OptionsGabarit, titre: string): void {
  const p = doc.page(t.page.l, t.page.h);
  const l = t.page.l - 2 * MARGE;
  // Titre en entier, sur deux lignes au plus.
  const titres = couperLignes(`Plan d’assemblage : ${titre}`, 5, l);
  const lignesTitre = titres.length > 2 ? [titres[0], ajuster(titres.slice(1).join(" "), 5, l)] : titres;
  lignesTitre.forEach((x, i) => p.gris(0).texte(MARGE, MARGE + 6 + i * 6, 5, x, "gauche", true));
  const dy = (lignesTitre.length - 1) * 6;
  const fmt = (v: number) => v.toLocaleString("fr-FR", { maximumFractionDigits: 0 });
  p.texte(MARGE, MARGE + 13 + dy, 3, `${fmt(d.largeur)} × ${fmt(d.hauteur)} mm, ${t.feuilles.length} feuille${t.feuilles.length > 1 ? "s" : ""} ${FORMATS[o.format].nom} (${t.colonnes} × ${t.lignes}), recouvrement ${fmt(t.recouvrement)} mm.`);
  const consignes = [
    "1. Imprimer toutes les feuilles à 100 % (taille réelle, sans « ajuster à la page »).",
    "2. Mesurer la règle de 50 mm en bas de chaque feuille.",
    "3. Couper le bord droit et le bas de chaque feuille le long des pointillés, puis coller sur la voisine en faisant coïncider les repères.",
  ];
  consignes.forEach((c, i) => p.texte(MARGE, MARGE + 20 + dy + i * 5, 2.8, ajuster(c, 2.8, l)));
  let yHaut = MARGE + 20 + dy + consignes.length * 5 + 2;
  if (o.avertissement) {
    const lignes = couperLignes(o.avertissement, 2.8, l);
    p.rgb(0.6, 0.1, 0.1);
    lignes.forEach((x, i) => p.texte(MARGE, yHaut + 4 + i * 4, 2.8, x));
    yHaut += 4 + lignes.length * 4 + 2;
  }
  // Légende des motifs en entier quand elle ne tient pas en pied de feuille.
  if (largeurTexte(o.pied, 2.4) > l) {
    const lignes = o.pied.split(" ; ").flatMap((x) => couperLignes(x, 2.6, l));
    p.gris(0).texte(MARGE, yHaut + 4, 2.8, "Légende des motifs :", "gauche", true);
    lignes.forEach((x, i) => p.gris(0.15).texte(MARGE, yHaut + 8 + i * 3.6, 2.6, x));
    yHaut += 8 + lignes.length * 3.6;
  }
  if (d.profondeurs?.length) {
    // Légende des profondeurs : un carré hachuré par niveau présent et sa profondeur.
    const pas = o.hachures ?? HACHURES;
    const fmt1 = (v: number) => v.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
    let x = MARGE;
    const y = yHaut + 3;
    p.gris(0).texte(x, y + 3.6, 2.8, "Profondeurs :", "gauche", true);
    x += largeurTexte("Profondeurs : ", 2.8) + 1;
    for (const n of [1, 2, 3] as const) {
      if (!d.profondeurs.some((z) => z.niveau === n)) continue;
      p.sauver().brut(`${x} ${y} 5 5 re W n`).rgb(0.75, 0.2, 0.1, true).epaisseur(0.25);
      const lignes: string[] = [];
      for (let c = x - 5; c <= x + 5; c += pas[n - 1]) lignes.push(`${c.toFixed(2)} ${y + 5} m ${(c + 5).toFixed(2)} ${y} l`);
      p.brut(...lignes, "S").restaurer();
      p.gris(0, true).epaisseur(0.2).rectangle(x, y, 5, 5);
      const mmN = d.mmProfondeurs?.[n - 1];
      const libelle = `niveau ${n}${mmN ? ` : ${fmt1(mmN)} mm` : ""}`;
      p.gris(0).texte(x + 6.5, y + 3.6, 2.8, libelle);
      x += 6.5 + largeurTexte(libelle, 2.8) + 5;
    }
    yHaut += 10;
  }
  // Vue d’ensemble : le dessin et la grille des feuilles, réduits pour tenir sur la page.
  const zone = { x: MARGE, y: yHaut + 4, l, h: t.page.h - BANDE_PIED - (yHaut + 4) - 4 };
  const k = Math.min(zone.l / t.couvert.l, zone.h / t.couvert.h);
  const ox = zone.x + (zone.l - t.couvert.l * k) / 2, oy = zone.y;
  p.sauver().brut(`${k} 0 0 ${k} ${ox} ${oy} cm`).sauver().brut(`1 0 0 1 ${t.decalage.x} ${t.decalage.y} cm`);
  contenu(p, d, { ...o, axes: false });
  p.restaurer();
  for (const f of t.feuilles) {
    // Numéro dans le coin de la feuille : il ne couvre plus le milieu du dessin.
    p.rgb(0.1, 0.35, 0.75, true).epaisseur(0.6 / k).rectangle(f.x, f.y, t.fenetre.l, t.fenetre.h);
    p.rgb(0.1, 0.35, 0.75).texte(f.x + 2.5 / k, f.y + 6 / k, 4.5 / k, `${f.ligne}-${f.colonne}`, "gauche", true);
  }
  p.restaurer();
  pied(p, o, "Plan d’assemblage");
}

/** Le PDF complet : plan d’assemblage puis une page par feuille. */
export function gabaritPdf(d: Dessin, o: OptionsGabarit, titre: string): { octets: Uint8Array; tuilage: Tuilage } {
  const t = tuiler(d.largeur, d.hauteur, o.format, o.orientation, o.recouvrement);
  const doc = new DocumentPdf({ titre: `Gabarit : ${titre}`, sujet: o.pied });
  planAssemblage(doc, d, t, o, titre);
  const { fenetre: w, recouvrement: r } = t;
  for (const f of t.feuilles) {
    const p = doc.page(t.page.l, t.page.h);
    // Contenu découpé à la fenêtre de la feuille.
    p.sauver().brut(`${w.x} ${w.y} ${w.l} ${w.h} re W n`, `1 0 0 1 ${w.x - f.x + t.decalage.x} ${w.y - f.y + t.decalage.y} cm`);
    contenu(p, d, o);
    p.restaurer();
    // Cadre, zones de recouvrement et repères de collage.
    p.gris(0.6, true).epaisseur(0.2).rectangle(w.x, w.y, w.l, w.h);
    p.gris(0.35, true).epaisseur(0.3).pointilles([2, 1.5]);
    if (f.colonne < t.colonnes) p.ligne(w.x + w.l - r, w.y, w.x + w.l - r, w.y + w.h);
    if (f.ligne < t.lignes) p.ligne(w.x, w.y + w.h - r, w.x + w.l, w.y + w.h - r);
    p.pointilles([]).gris(0, true).epaisseur(0.3);
    const croix = (x: number, y: number) => p.ligne(x - 3, y, x + 3, y).ligne(x, y - 3, x, y + 3);
    if (f.colonne < t.colonnes) {
      croix(w.x + w.l - r / 2, w.y + r / 2 + 3);
      croix(w.x + w.l - r / 2, w.y + w.h - r / 2 - 3);
    }
    if (f.ligne < t.lignes) {
      croix(w.x + r / 2 + 3, w.y + w.h - r / 2);
      croix(w.x + w.l - r / 2 - 3, w.y + w.h - r / 2);
    }
    p.gris(0).texte(w.x, w.y - 3, 3.2, `${f.ligne}-${f.colonne}`, "gauche", true);
    p.gris(0.35).texte(w.x + w.l, w.y - 3, 2.4, `ligne ${f.ligne} sur ${t.lignes}, colonne ${f.colonne} sur ${t.colonnes}`, "droite");
    pied(p, o, `${titre} · feuille ${f.ligne}-${f.colonne}`);
  }
  return { octets: doc.produire(), tuilage: t };
}

/** Planches d’atelier (015) : jusqu’à 12 motifs par document, un par case, avec nom, aire et source. */
export interface CasePlanche {
  titre: string;
  legende: string;
  dessin: Dessin;
}

export function planchesPdf(cases: CasePlanche[], format: "a4" | "a3", titre: string): Uint8Array {
  const doc = new DocumentPdf({ titre });
  const page = FORMATS[format];
  const colonnes = format === "a3" ? 3 : 2, lignesParPage = 3;
  const l = page.l - 2 * MARGE, h = page.h - MARGE - 14;
  const cl = l / colonnes, ch = h / lignesParPage;
  for (let debut = 0; debut < cases.length; debut += colonnes * lignesParPage) {
    const p = doc.page(page.l, page.h);
    p.gris(0).texte(MARGE, MARGE - 2, 4, ajuster(titre, 4, l), "gauche", true);
    cases.slice(debut, debut + colonnes * lignesParPage).forEach((c, i) => {
      const x = MARGE + (i % colonnes) * cl, y = MARGE + 2 + Math.floor(i / colonnes) * ch;
      p.gris(0.8, true).epaisseur(0.2).rectangle(x + 1, y + 1, cl - 2, ch - 2);
      const zone = { l: cl - 10, h: ch - 22 };
      const k = Math.min(zone.l / c.dessin.largeur, zone.h / c.dessin.hauteur);
      const ox = x + 5 + (zone.l - c.dessin.largeur * k) / 2, oy = y + 5 + (zone.h - c.dessin.hauteur * k) / 2;
      p.sauver().brut(`${k} 0 0 ${k} ${ox} ${oy} cm`);
      for (const f of c.dessin.formes) p.gris(f.couleur === "encre" ? 0 : 1).chemin(versPdf(f.cmds), f.regle === "evenodd" ? "f*" : "f");
      p.restaurer();
      p.gris(0).texte(x + 5, y + ch - 12, 3.4, ajuster(c.titre, 3.4, cl - 10), "gauche", true);
      p.gris(0.3).texte(x + 5, y + ch - 7, 2.3, ajuster(c.legende, 2.3, cl - 10));
    });
    p.gris(0.35).texte(MARGE, page.h - 6, 2.2, "Motifs, gharel.github.io/motifs · tracés CC BY 4.0 · relevés d’après des ouvrages du domaine public");
  }
  return doc.produire();
}
