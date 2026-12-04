import { describe, expect, it } from "vitest";
import { BANDE_PIED, MARGE, meilleureOrientation, tuiler } from "./tuilage";

describe("tuiler", () => {
  it("une feuille suffit pour un petit motif", () => {
    const t = tuiler(100, 150, "a4", "portrait", 10);
    expect(t.feuilles).toHaveLength(1);
    expect(t.fenetre).toEqual({ x: MARGE, y: MARGE, l: 210 - 2 * MARGE, h: 297 - MARGE - BANDE_PIED });
  });
  it("compte les feuilles avec le recouvrement", () => {
    // fenêtre A4 portrait 190 × 265, pas 180 × 255
    const t = tuiler(400, 600, "a4", "portrait", 10);
    expect([t.colonnes, t.lignes]).toEqual([3, 3]);
    expect(t.feuilles[4]).toEqual({ ligne: 2, colonne: 2, x: 180, y: 255 });
    expect(t.couvert.l).toBe(3 * 180 + 10);
    expect(t.decalage.x).toBeCloseTo((550 - 400) / 2);
  });
  it("tient compte de l’orientation et du format", () => {
    expect(tuiler(250, 170, "a4", "paysage", 10).feuilles).toHaveLength(1);
    expect(meilleureOrientation(250, 170, "a4", 10)).toBe("paysage");
    expect(tuiler(400, 600, "a3", "portrait", 10).feuilles).toHaveLength(4);
  });
  it("bord exact : pas de feuille en trop", () => {
    expect(tuiler(190, 265, "a4", "portrait", 10).feuilles).toHaveLength(1);
  });
});
