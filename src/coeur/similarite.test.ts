import { describe, expect, it } from "vitest";
import { empreinteBitmap, empreinteTrace, plusProches, similarite, type Polyligne } from "./similarite";

const carre = (x: number, y: number, c: number): Polyligne => [[x, y], [x + c, y], [x + c, y + c], [x, y + c], [x, y]];
const cercle = (cx: number, cy: number, r: number): Polyligne => Array.from({ length: 41 }, (_, i) => [cx + r * Math.cos((i / 40) * 2 * Math.PI), cy + r * Math.sin((i / 40) * 2 * Math.PI)] as [number, number]);
const croix: Polyligne[] = [[[45, 0], [55, 0], [55, 100], [45, 100], [45, 0]], [[0, 45], [100, 45], [100, 55], [0, 55], [0, 45]]];
const L: Polyligne[] = [[[0, 0], [20, 0], [20, 80], [60, 80], [60, 100], [0, 100], [0, 0]]];

describe("similarité des formes (spec 029)", () => {
  it("un motif comparé à lui-même vaut 1, quelle que soit l’échelle", () => {
    const a = empreinteTrace([cercle(50, 50, 40)], "nonzero");
    const b = empreinteTrace([cercle(500, 500, 400)], "nonzero");
    expect(similarite(a, a)).toBeCloseTo(1, 5);
    expect(similarite(a, b)).toBeGreaterThan(0.97);
  });

  it("retrouve une forme tournée ou en miroir", () => {
    const tourne: Polyligne[] = [L[0].map(([x, y]) => [100 - y, x] as [number, number])];
    const miroir: Polyligne[] = [L[0].map(([x, y]) => [60 - x, y] as [number, number])];
    const a = empreinteTrace(L, "nonzero");
    expect(similarite(a, empreinteTrace(tourne, "nonzero"))).toBeGreaterThan(0.95);
    expect(similarite(a, empreinteTrace(miroir, "nonzero"))).toBeGreaterThan(0.95);
  });

  it("sans rotations, une forme couchée ne retrouve pas sa version debout ; les proportions comptent", () => {
    const debout = empreinteTrace([carre(0, 0, 10).map(([x, y]) => [x, y * 6] as [number, number])], "nonzero");
    const couche = empreinteTrace([carre(0, 0, 10).map(([x, y]) => [x * 6, y] as [number, number])], "nonzero");
    expect(similarite(debout, couche)).toBeGreaterThan(0.95);
    expect(similarite(debout, couche, { rotations: false })).toBeLessThan(0.5);
  });

  it("distingue les formes différentes", () => {
    const c = empreinteTrace([cercle(50, 50, 40)], "nonzero");
    const c2 = empreinteTrace([cercle(50, 50, 38)], "nonzero");
    const x = empreinteTrace(croix, "nonzero");
    expect(similarite(c, c2)).toBeGreaterThan(similarite(c, x) + 0.3);
  });

  it("evenodd creuse un trou, nonzero non", () => {
    const anneau = [cercle(50, 50, 40), cercle(50, 50, 25)];
    const plein = empreinteTrace(anneau, "nonzero");
    const creux = empreinteTrace(anneau, "evenodd");
    expect(creux.encre).toBeLessThan(plein.encre * 0.75);
  });

  it("un masque binaire se compare à un tracé", () => {
    const l = 50, h = 50, m = new Uint8Array(l * h);
    for (let y = 10; y < 40; y++) for (let x = 10; x < 40; x++) m[y * l + x] = 1;
    expect(similarite(empreinteBitmap(m, l, h), empreinteTrace([carre(0, 0, 10)], "nonzero"))).toBeGreaterThan(0.95);
  });

  it("classe les candidats du plus proche au moins proche", () => {
    const cible = empreinteTrace([cercle(0, 0, 10)], "nonzero");
    const r = plusProches(cible, [
      { id: "croix", empreinte: empreinteTrace(croix, "nonzero") },
      { id: "rond", empreinte: empreinteTrace([cercle(5, 5, 30)], "nonzero") },
      { id: "L", empreinte: empreinteTrace(L, "nonzero") },
    ], 2);
    expect(r.map((x) => x.id)).toEqual(["rond", expect.any(String)]);
    expect(r).toHaveLength(2);
  });

  it("une seule suggestion par entrée quand on le demande", () => {
    const rond = (r: number) => empreinteTrace([cercle(0, 0, r)], "nonzero");
    const c = [{ id: "a1", empreinte: rond(10) }, { id: "a2", empreinte: rond(12) }, { id: "b", empreinte: empreinteTrace(croix, "nonzero") }];
    const r = plusProches(rond(11), c, 2, (id) => id[0]);
    expect(r.map((x) => x.id[0])).toEqual(["a", "b"]);
  });

  it("une empreinte vide ne plante pas", () => {
    const vide = empreinteTrace([], "nonzero");
    expect(similarite(vide, vide)).toBe(0);
  });
});
