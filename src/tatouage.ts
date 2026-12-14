// Pièce de tatouage (spec 032) : état en cours, dessins à plat et développés, aperçu sur le membre.

import { boite, deformer, transformer, versSvg, type Commande, type Polyligne } from "./coeur/chemin";
import { projeteur } from "./coeur/enroulement";
import { composerBande, dimensions, estMembre, motifsDe, PIECE_VIDE, placerPanneauMotifs, secteurMembre, ZONES, type PieceTatouage } from "./coeur/tatouage";
import { motif } from "./corpus";
import { anneaux, aPlacer, commandesDe, contourSecteur, couperBande, formesFrise, rectangle, versCommandes, type Dessin, type Forme, type Trait } from "./dessin";
import { ecrireReglage, reglage } from "./stockage";
import type { Motif } from "./types";

/** La pièce en cours dans l’atelier, avec le nom et l’identifiant de son enregistrement. */
export type TatouageCourant = PieceTatouage & { id: string | null; nom: string };

export function tatouageCourant(): TatouageCourant {
  return { ...PIECE_VIDE, id: null, nom: "", ...reglage<Partial<TatouageCourant>>("tatouage", {}) };
}

export function ecrireTatouage(p: TatouageCourant): void {
  ecrireReglage("tatouage", p);
}

const nb = (v: number) => v.toLocaleString("fr-FR", { maximumFractionDigits: 0 });

/** Formes d’un élément (bande ou panneau), à plat dans le repère du déroulé, avec ses passages. */
export function formesElements(p: PieceTatouage): { id: string; formes: Forme[]; passages?: number }[] {
  const { l } = dimensions(p);
  const membre = estMembre(p);
  const sortie: { id: string; formes: Forme[]; passages?: number }[] = [];
  for (const b of p.bandes) {
    const seq = b.sequence.map((id) => motif(id)).filter((m): m is Motif => !!m);
    const r = composerBande(seq.map(aPlacer), b, l, membre);
    if (!r) {
      sortie.push({ id: b.id, formes: [] });
      continue;
    }
    const formes = formesFrise(seq, r.c, false).map((f) => ({ ...f, cmds: transformer(f.cmds, [1, 0, 0, 1, 0, b.y]) }));
    sortie.push({ id: b.id, formes, passages: r.repetitions });
  }
  for (const q of p.panneaux) {
    const ms = [q.motif, ...(q.autres ?? [])].map((id) => (id ? motif(id) : undefined)).filter((m): m is Motif => !!m);
    const formes: Forme[] = [];
    if (q.bordure && q.bordure > 0) {
      const e = Math.min(q.bordure, q.largeur / 4, q.hauteur / 4);
      formes.push({ cmds: [...rectangle(q.x, q.y, q.largeur, q.hauteur), ...rectangle(q.x + e, q.y + e, q.largeur - 2 * e, q.hauteur - 2 * e)], regle: "evenodd", couleur: "encre" });
    }
    const cases = placerPanneauMotifs(ms.map((m) => aPlacer(m).vb), q);
    for (const c of cases) formes.push({ cmds: transformer(commandesDe(ms[c.i]), c.matrice), regle: ms[c.i].trace.remplissage, couleur: "encre" });
    sortie.push({ id: q.id, formes });
  }
  return sortie;
}

const ligne = (x0: number, y0: number, x1: number, y1: number): Commande[] => [{ t: "M", x: x0, y: y0 }, { t: "L", x: x1, y: y1 }];

export function titreTatouage(p: PieceTatouage, nom = ""): string {
  const z = ZONES[p.zone]?.nom ?? "Zone";
  return `${nom || "Pièce de tatouage"} · ${z.toLowerCase()}${estMembre(p) ? `, tours de ${nb(p.tourHaut)} et ${nb(p.tourBas)} mm sur ${nb(p.longueur)} mm` : `, ${nb(p.largeur)} × ${nb(p.hauteur)} mm`}`;
}

/** Le déroulé à plat (rectangle) : jointure aux deux bords, axe de la face visible au milieu. */
export function dessinDeroule(p: PieceTatouage, nom = ""): Dessin {
  const { l, h } = dimensions(p);
  const formes = formesElements(p).flatMap((e) => e.formes);
  const traits: Trait[] = [{ cmds: rectangle(0, 0, l, h), epaisseur: 0.3, repere: true }];
  if (estMembre(p)) {
    traits.push({ cmds: ligne(0, -3, 0, h + 3), epaisseur: 0.4, tirets: [2, 1.5], repere: true }, { cmds: ligne(l, -3, l, h + 3), epaisseur: 0.4, tirets: [2, 1.5], repere: true });
    traits.push({ cmds: ligne(l / 2, -3, l / 2, h + 3), epaisseur: 0.25, tirets: [0.6, 1.4], repere: true });
  }
  return { largeur: l, hauteur: h, formes, traits, motifs: motifsDe(p), titre: titreTatouage(p, nom) };
}

/**
 * Le gabarit : autour d’un membre, le déroulé projeté sur le développé du tronc de cône (secteur
 * d’anneau dont les arcs mesurent les deux tours) ; sur une zone plane, le déroulé lui-même.
 */
export function dessinGabaritTatouage(p: PieceTatouage, nom = ""): Dessin {
  const plat = dessinDeroule(p, nom);
  if (!estMembre(p)) return plat;
  const { l, h } = dimensions(p);
  const s = secteurMembre(p);
  const proj = projeteur(s, l, h);
  const formes: Forme[] = plat.formes.map((f) => ({ ...f, cmds: deformer(anneaux(f.cmds).flatMap(versCommandes), proj, 1.5, 0.15) }));
  const contour = contourSecteur(proj, l, 0, h);
  const pts = (x: number) => {
    const [ax, ay] = proj(x, 0), [bx, by] = proj(x, h);
    return ligne(ax, ay, bx, by);
  };
  const traits: Trait[] = [
    { cmds: contour, epaisseur: 0.3, repere: true },
    { cmds: pts(0), epaisseur: 0.4, tirets: [2, 1.5], repere: true },
    { cmds: pts(l), epaisseur: 0.4, tirets: [2, 1.5], repere: true },
    { cmds: pts(l / 2), epaisseur: 0.25, tirets: [0.6, 1.4], repere: true },
  ];
  const b = boite([...contour, ...formes.flatMap((f) => f.cmds)]);
  const dx = -b.x, dy = -b.y;
  const dec = (c: Commande[]) => transformer(c, [1, 0, 0, 1, dx, dy]);
  return { largeur: b.l, hauteur: b.h, formes: formes.map((f) => ({ ...f, cmds: dec(f.cmds) })), traits: traits.map((t) => ({ ...t, cmds: dec(t.cmds) })), motifs: plat.motifs, titre: `${plat.titre} (développé)` };
}

/** Aperçu de face : la pièce posée sur le membre (tronc de cône), tournée de `rot` degrés. */
export function svgMembre(p: PieceTatouage, rot: number): string {
  const { l, h } = dimensions(p);
  const membre = estMembre(p);
  const rH = (membre ? p.tourHaut : p.largeur * 2) / (2 * Math.PI), rB = (membre ? p.tourBas : p.largeur * 2) / (2 * Math.PI);
  const rayon = (y: number) => rH + ((rB - rH) * y) / h;
  const phi = (x: number) => (2 * Math.PI * (x - l / 2)) / l + (rot * Math.PI) / 180;
  const proj = (x: number, y: number): [number, number] => {
    const a = phi(x), r = rayon(y);
    const sx = Math.sin(a);
    return [r * sx, y];
  };
  // Seule la moitié visible du membre est dessinée : chaque forme est coupée à cette fenêtre (avec ses
  // copies d’un tour de plus ou de moins), ce qui garde les filets qui font tout le tour.
  const debut = l / 2 + ((-Math.PI / 2 - (rot * Math.PI) / 180) * l) / (2 * Math.PI);
  const fin = debut + l / 2;
  const echanger = (a: Polyligne): Polyligne => a.map(([x, y]) => [y, x]);
  let corps = "";
  for (const e of formesElements(p))
    for (const f of e.formes) {
      const morceaux: Polyligne[] = [];
      for (const k of [-2 * l, -l, 0, l, 2 * l])
        for (const a of anneaux(f.cmds)) {
          const c = echanger(couperBande(echanger(a.map(([x, y]) => [x + k, y])), debut, fin));
          if (c.length > 2) morceaux.push(c);
        }
      if (!morceaux.length) continue;
      const cmds = morceaux.flatMap(versCommandes);
      const b = boite(cmds);
      const opacite = 0.55 + 0.45 * Math.max(0, Math.cos(phi(b.x + b.l / 2)));
      corps += `<path d="${versSvg(deformer(cmds, proj, 2, 0.4))}" fill-rule="${f.regle}" fill="var(--encre)" opacity="${opacite.toFixed(2)}"/>`;
    }
  const n = 24, g: string[] = [], d: string[] = [];
  for (let i = 0; i <= n; i++) {
    const y = (h * i) / n, r = rayon(y);
    g.push(`${(-r).toFixed(2)} ${y.toFixed(2)}`);
    d.unshift(`${r.toFixed(2)} ${y.toFixed(2)}`);
  }
  const rMax = Math.max(rH, rB);
  return `<svg viewBox="${(-rMax - 4).toFixed(1)} -4 ${(2 * rMax + 8).toFixed(1)} ${(h + 8).toFixed(1)}"><path d="M${g.join("L")}L${d.join("L")}Z" fill="var(--papier)" stroke="var(--muted-foreground)" stroke-width="0.6"/>${corps}</svg>`;
}

