import { describe, expect, it } from "vitest";
import { lotSuivant, TAILLE_LOT } from "./lots";

describe("lots (spec 022)", () => {
  it("premier lot, lot suivant, fin de liste", () => {
    expect(lotSuivant(683, 0)).toEqual([0, TAILLE_LOT]);
    expect(lotSuivant(683, 24, 24)).toEqual([24, 48]);
    expect(lotSuivant(683, 672, 24)).toEqual([672, 683]);
    expect(lotSuivant(683, 683, 24)).toEqual([683, 683]);
  });
  it("liste vide ou courte", () => {
    expect(lotSuivant(0, 0)).toEqual([0, 0]);
    expect(lotSuivant(5, 0, 24)).toEqual([0, 5]);
  });
  it("valeurs hors bornes ramenées dans la liste", () => {
    expect(lotSuivant(10, -3, 4)).toEqual([0, 4]);
    expect(lotSuivant(10, 50, 4)).toEqual([10, 10]);
    expect(lotSuivant(10, 0, 0)).toEqual([0, 1]);
  });
  it("tous les éléments une fois, dans l’ordre", () => {
    const vus: number[] = [];
    for (let a = 0; a < 100; ) {
      const [d, f] = lotSuivant(100, a, 24);
      for (let i = d; i < f; i++) vus.push(i);
      a = f;
    }
    expect(vus).toEqual([...Array(100).keys()]);
  });
});
