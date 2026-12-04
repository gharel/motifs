import { describe, expect, it } from "vitest";
import { appliquer } from "./chemin";
import { composer, margeFilets, OPTIONS_PAR_DEFAUT, pourLongueur, type MotifAPlacer, type OptionsFrise } from "./frise";

const A: MotifAPlacer = { id: "a", vb: { x: 0, y: 0, l: 100, h: 200 } };
const B: MotifAPlacer = { id: "b", vb: { x: 10, y: 20, l: 300, h: 100 } };
const sans: OptionsFrise = { ...OPTIONS_PAR_DEFAUT, filets: 0, espacement: 4, hauteur: 40 };

describe("composer", () => {
  it("met chaque motif à la hauteur de bande, proportions gardées", () => {
    const f = composer([A, B], { ...sans, repetitions: 1 });
    expect(f.placements.map((p) => p.largeur)).toEqual([20, 120]);
    expect(f.placements.map((p) => p.hauteur)).toEqual([40, 40]);
  });
  it("donne la longueur exacte au dixième de mm", () => {
    const f = composer([A, B], { ...sans, repetitions: 3 });
    expect(f.placements).toHaveLength(6);
    expect(Math.round(f.longueur * 10) / 10).toBe(3 * (20 + 120 + 2 * 4));
    expect(f.module).toBeCloseTo(148);
  });
  it("place les coins du viewBox aux bons endroits pour chaque symétrie", () => {
    const coins = (sym: OptionsFrise["symetrie"]) => {
      const p = composer([B, B], { ...sans, repetitions: 1, symetrie: sym }).placements[1];
      return [appliquer(p.matrice, 10, 20), appliquer(p.matrice, 310, 120)].map(([x, y]) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100]);
    };
    // deuxième élément : commence à 120 + 4 + 2 = 126, largeur 120
    expect(coins("translation")).toEqual([[126, 0], [246, 40]]);
    expect(coins("miroir")).toEqual([[246, 0], [126, 40]]);
    expect(coins("retournement")).toEqual([[126, 40], [246, 0]]);
    expect(coins("demi-tour")).toEqual([[246, 40], [126, 0]]);
  });
  it("le premier élément n’est jamais retourné", () => {
    const p = composer([A], { ...sans, symetrie: "demi-tour" }).placements;
    expect(p[0].retourneH || p[0].retourneV).toBe(false);
    expect(p[1].retourneH && p[1].retourneV).toBe(true);
  });
  it("réserve la place des filets en haut et en bas", () => {
    const o: OptionsFrise = { ...OPTIONS_PAR_DEFAUT, filets: 2, epaisseurFilet: 1, ecartFilet: 2, hauteur: 40 };
    expect(margeFilets(o)).toBe(2 * 1 + 2 + 2);
    const f = composer([A], o);
    expect(f.hauteurUtile).toBe(40 - 12);
    expect(f.filets.map((x) => x.y)).toEqual([0, 39, 3, 36]);
  });
});

describe("pourLongueur", () => {
  it("ajuste l’espacement pour tomber juste", () => {
    const r = pourLongueur([A, B], sans, 500);
    expect(r?.repetitions).toBe(3);
    const f = composer([A, B], { ...sans, repetitions: r!.repetitions, espacement: r!.espacement });
    expect(f.longueur).toBeCloseTo(500, 6);
  });
  it("refuse une longueur plus courte que la séquence", () => {
    expect(pourLongueur([A, B], sans, 100)).toBeNull();
  });
});
