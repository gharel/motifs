import { describe, expect, it } from "vitest";
import { arc, boiteSecteur, cone, cylindre, profil, projeteur } from "./enroulement";

describe("cylindre", () => {
  it("propose le nombre entier de passages le plus proche et ajuste l’espacement", () => {
    const r = cylindre(100, 30, 4, 1, false); // C = 314,16 ; module 34 → 9,24 → 9
    expect(r.repetitions).toBe(9);
    expect(r.espacement * 9 + 9 * 30).toBeCloseTo(Math.PI * 100, 6);
    expect(r.ecart).toBeCloseTo(Math.PI * 100 - 9 * 34, 6);
    expect(r.echelle * 9 * 34).toBeCloseTo(Math.PI * 100, 6);
  });
  it("garde un nombre pair d’éléments avec une symétrie alternée", () => {
    const r = cylindre(100, 30, 4, 1, true);
    expect(r.repetitions % 2).toBe(0);
    expect([8, 10]).toContain(r.repetitions);
  });
});

describe("cône tronqué", () => {
  const s = cone(90, 130, 40);
  it("calcule génératrice, rayons et angle", () => {
    const g = Math.hypot(40, 20);
    expect(s.generatrice).toBeCloseTo(g);
    expect(s.rGrand).toBeCloseTo((g * 130) / 40);
    expect(s.rPetit).toBeCloseTo(s.rGrand - g);
    expect(s.angle).toBeCloseTo((Math.PI * 130) / s.rGrand);
  });
  it("ferme la jointure à 0,1 mm près : arcs = π × diamètres", () => {
    expect(Math.abs(arc(s, false) - Math.PI * 130)).toBeLessThan(0.1);
    expect(Math.abs(arc(s, true) - Math.PI * 90)).toBeLessThan(0.1);
  });
  it("projette la frise sur le secteur : haut sur le petit rayon, bas sur le grand", () => {
    const p = projeteur(s, 300, 40);
    expect(Math.hypot(...p(0, 40))).toBeCloseTo(s.rGrand);
    expect(Math.hypot(...p(150, 0))).toBeCloseTo(s.rPetit);
    // les deux bouts de la frise tombent sur les deux bords du secteur, à l’angle θ l’un de l’autre
    const [ax, ay] = p(0, 40), [bx, by] = p(300, 40);
    expect(Math.atan2(bx, by) - Math.atan2(ax, ay)).toBeCloseTo(s.angle);
  });
  it("grande base en haut : le haut de la frise reste en haut", () => {
    const t = cone(130, 90, 40);
    const p = projeteur(t, 300, 40);
    expect(p(150, 0)[1]).toBeCloseTo(0);
    expect(p(150, 40)[1]).toBeCloseTo(t.generatrice);
  });
  it("cylindre comme cas limite", () => {
    const c = cone(100, 100, 40);
    expect(c.angle).toBe(0);
    expect(arc(c, true)).toBeCloseTo(Math.PI * 100);
    expect(boiteSecteur(c).l).toBeCloseTo(Math.PI * 100);
  });
});

describe("profil mesuré", () => {
  it("raccorde des bandes coniques successives, de haut en bas", () => {
    const b = profil([
      { hauteur: 0, diametre: 140 },
      { hauteur: 100, diametre: 100 },
      { hauteur: 50, diametre: 120 },
    ]);
    expect(b).toHaveLength(2);
    expect([b[0].dHaut, b[0].dBas, b[1].dHaut, b[1].dBas]).toEqual([100, 120, 120, 140]);
    expect(arc(b[0], false)).toBeCloseTo(arc(b[1], true)); // raccord
  });
});
