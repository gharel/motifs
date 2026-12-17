import { describe, expect, it } from "vitest";
import { voisinage } from "./voisins";

describe("voisins d’une fiche", () => {
  const ids = ["a", "b", "c"];
  it("milieu, extrémités", () => {
    expect(voisinage(ids, "b")).toEqual({ rang: 1, total: 3, precedent: "a", suivant: "c" });
    expect(voisinage(ids, "a")).toEqual({ rang: 0, total: 3, precedent: null, suivant: "b" });
    expect(voisinage(ids, "c")).toEqual({ rang: 2, total: 3, precedent: "b", suivant: null });
  });
  it("motif absent de la liste", () => {
    expect(voisinage(ids, "z")).toBeNull();
    expect(voisinage([], "a")).toBeNull();
  });
  it("une variante est retrouvée par la clé de son entrée", () => {
    const cle = (id: string) => id.replace(/-d\d+$/, "");
    expect(voisinage(["x-d0", "y-d0", "z-d0"], "y-d3", cle)).toEqual({ rang: 1, total: 3, precedent: "x-d0", suivant: "z-d0" });
    expect(voisinage(["x-d0"], "q-d1", cle)).toBeNull();
  });
});
