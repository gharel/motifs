import { describe, expect, it } from "vitest";
import { poser, projectionCylindre, projectionPerspective } from "./apercu";

describe("projectionPerspective", () => {
  it("les coins du quadrilatère tombent aux coins du dessin", () => {
    const p = projectionPerspective(
      [
        [10, 10],
        [110, 20],
        [100, 90],
        [20, 80],
      ],
      200,
      100,
    );
    const q = p(10.001, 10.001)!;
    expect(q.u).toBeCloseTo(0, 1);
    expect(q.v).toBeCloseTo(0, 1);
    expect(p(5, 5)).toBeNull();
  });
});

describe("projectionCylindre", () => {
  const c = { axe: 100, haut: 50, rayon: 50, diametre: 100, rotation: 0 }; // 1 px de photo par mm
  it("au milieu de la face, le milieu de la frise", () => {
    const q = projectionCylindre(c, 200, 20, 2)(100, 55)!;
    expect(q.u / 2).toBeCloseTo(100, 0);
    expect(q.v / 2).toBeCloseTo(5, 0);
    expect(q.ombre).toBeCloseTo(1, 2);
  });
  it("hors de la bande ou du cylindre : rien", () => {
    const p = projectionCylindre(c, 200, 20, 2);
    expect(p(100, 49)).toBeNull();
    expect(p(100, 71)).toBeNull();
    expect(p(151, 55)).toBeNull();
  });
  it("au bord, la frise avance d’un quart de tour (π·D/4)", () => {
    const q = projectionCylindre({ ...c, diametre: 100 }, 400, 20, 1)(149.99, 55)!;
    expect(q.u).toBeCloseTo(200 + (Math.PI * 100) / 4, -1);
  });
});

describe("poser", () => {
  it("multiplier : l’encre noire assombrit, le reste ne bouge pas", () => {
    const photo = new Uint8ClampedArray([200, 150, 100, 255, 200, 150, 100, 255]);
    const dessin = new Uint8ClampedArray([0, 0, 0, 255]);
    const p = (x: number) => (x < 1 ? { u: 0, v: 0, ombre: 1 } : null);
    const s = poser(photo, 2, 1, dessin, 1, 1, p, { opacite: 1, mode: "multiplier", couleur: [0, 0, 0] });
    expect(Array.from(s)).toEqual([0, 0, 0, 255, 200, 150, 100, 255]);
    const demi = poser(photo, 2, 1, dessin, 1, 1, p, { opacite: 0.5, mode: "multiplier", couleur: [0, 0, 0] });
    expect(demi[0]).toBe(100);
  });
});
