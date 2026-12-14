import { describe, expect, it } from "vitest";
import { arc } from "./enroulement";
import { aimanter, cibles, composerBande, contenir, dimensions, motifsDe, PIECE_VIDE, placerPanneau, placerPanneauMotifs, secteurMembre, type Bande, type PieceTatouage } from "./tatouage";

const bande = (o: Partial<Bande> = {}): Bande => ({ id: "b1", y: 0, hauteur: 30, sequence: ["a"], espacement: 4, symetrie: "translation", filets: 0, epaisseurFilet: 1, ecartFilet: 1, ...o });
const carre = { id: "a", vb: { x: 0, y: 0, l: 100, h: 100 } };

describe("zone du corps", () => {
  it("un membre se déroule sur son tour moyen et sa longueur", () => {
    expect(dimensions(PIECE_VIDE)).toEqual({ l: 220, h: 240 });
    expect(dimensions({ ...PIECE_VIDE, zone: "dos", largeur: 380, hauteur: 450 })).toEqual({ l: 380, h: 450 });
  });
  it("le développé du tronc de cône a pour arcs les tours mesurés et pour génératrice la longueur", () => {
    const s = secteurMembre(PIECE_VIDE);
    expect(s.generatrice).toBeCloseTo(240, 6);
    expect(arc(s, true)).toBeCloseTo(270, 1);
    expect(arc(s, false)).toBeCloseTo(170, 1);
  });
});

describe("bandes", () => {
  it("autour d’un membre, la bande tombe juste au tour moyen", () => {
    const r = composerBande([carre], bande(), 220, true)!;
    expect(r.c.longueur).toBeCloseTo(220, 6);
    expect(r.repetitions).toBe(Math.round(220 / 34));
  });
  it("avec une symétrie alternée, le nombre d’éléments reste pair à la jointure", () => {
    const r = composerBande([carre], bande({ symetrie: "miroir" }), 220, true)!;
    expect(r.repetitions % 2).toBe(0);
    expect(r.c.longueur).toBeCloseTo(220, 6);
  });
  it("sur une zone plane, la bande remplit la largeur ; une bande vide ou trop étroite ne rend rien", () => {
    expect(composerBande([carre], bande(), 380, false)!.c.longueur).toBeCloseTo(380, 6);
    expect(composerBande([], bande(), 380, false)).toBeNull();
    expect(composerBande([carre], bande({ hauteur: 300 }), 100, false)).toBeNull();
  });
});

describe("panneaux", () => {
  it("un motif seul tient dans le panneau, centré, proportions gardées", () => {
    const [m] = placerPanneau(carre.vb, { x: 10, y: 20, largeur: 60, hauteur: 40, miroir: false, rotation: 0, pavage: 1 });
    expect(m[0]).toBeCloseTo(0.4);
    expect(m[4] + 50 * m[0]).toBeCloseTo(40);
    expect(m[5] + 50 * m[3]).toBeCloseTo(40);
  });
  it("miroir et rotation d’un quart de tour", () => {
    const [m] = placerPanneau({ x: 0, y: 0, l: 200, h: 100 }, { x: 0, y: 0, largeur: 50, hauteur: 100, miroir: true, rotation: 90, pavage: 1 });
    // un motif couché (200 × 100) tourné devient debout : 50 × 100 au plus, échelle 0,5
    expect(Math.abs(m[1])).toBeCloseTo(0.5);
    expect(m[0]).toBeCloseTo(0);
  });
  it("un pavage de 3 colonnes remplit le panneau de rangées entières", () => {
    expect(placerPanneau(carre.vb, { x: 0, y: 0, largeur: 90, hauteur: 60, miroir: false, rotation: 0, pavage: 3 })).toHaveLength(6);
  });
});

describe("panneaux variés", () => {
  const cadre = { x: 0, y: 0, largeur: 90, hauteur: 60, miroir: false, rotation: 0 as const, pavage: 3 };
  it("deux motifs alternent en damier", () => {
    expect(placerPanneauMotifs([carre.vb, carre.vb], cadre).map((c) => c.i)).toEqual([0, 1, 0, 1, 0, 1]);
  });
  it("une case sur deux en miroir : l’échelle horizontale change de signe", () => {
    const c = placerPanneauMotifs([carre.vb], { ...cadre, alterne: "miroir" });
    expect(Math.sign(c[0].matrice[0])).toBe(1);
    expect(Math.sign(c[1].matrice[0])).toBe(-1);
    expect(Math.sign(c[1].matrice[3])).toBe(1);
  });
  it("en demi-tour, les deux échelles changent de signe", () => {
    const c = placerPanneauMotifs([carre.vb], { ...cadre, alterne: "demi-tour" });
    expect(Math.sign(c[1].matrice[0])).toBe(-1);
    expect(Math.sign(c[1].matrice[3])).toBe(-1);
  });
  it("autant de motifs que de cases : tous différents", () => {
    const six = Array.from({ length: 6 }, () => carre.vb);
    expect(placerPanneauMotifs(six, cadre).map((c) => c.i)).toEqual([0, 1, 2, 3, 4, 5]);
  });
  it("trois motifs sur trois colonnes : chaque rangée décale, pas de colonne répétée", () => {
    const i = placerPanneauMotifs([carre.vb, carre.vb, carre.vb], cadre).map((c) => c.i);
    expect(i).toEqual([0, 1, 2, 1, 2, 0]);
  });
});

describe("édition", () => {
  const p: PieceTatouage = { ...PIECE_VIDE, bandes: [bande({ id: "b1", y: 0, hauteur: 30 })], panneaux: [{ id: "p1", x: 40, y: 50, largeur: 60, hauteur: 60, motif: "a", miroir: false, rotation: 0, pavage: 1 }] };
  it("un élément reste dans le déroulé, 5 mm au moins", () => {
    expect(contenir({ x: -10, y: 230, largeur: 2, hauteur: 30 }, 220, 240)).toEqual({ x: 0, y: 210, largeur: 5, hauteur: 30 });
  });
  it("le magnétisme colle aux bords, à l’axe et aux autres éléments", () => {
    const c = cibles(p, "p1");
    expect(c.x).toContain(110);
    expect(c.y).toContain(30);
    expect(aimanter(28, [0, 60], c.y, 3)).toBe(30);
    expect(aimanter(52, [0, 60], c.x, 3)).toBe(50); // bord droit sur l’axe (110)
    expect(aimanter(70, [0], c.x, 3)).toBe(70);
  });
  it("liste les motifs utilisés sans doublon", () => {
    expect(motifsDe({ ...p, bandes: [...p.bandes, bande({ id: "b2", sequence: ["c", "a"] })] })).toEqual(["a", "c"]);
    expect(motifsDe({ ...p, panneaux: [{ ...p.panneaux[0], autres: ["d", "a"] }] })).toEqual(["a", "d"]);
  });
});
