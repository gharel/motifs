import { describe, expect, it } from "vitest";
import { bilanAjout } from "./ajout";

describe("bilanAjout", () => {
  it("compte les nouveaux et les mises à jour", () => {
    expect(bilanAjout(["a", "b"], [{ id: "b" }, { id: "c" }, { id: "d" }])).toEqual({ nouveaux: 2, misAJour: 1 });
  });
  it("un fichier vide ne change rien", () => {
    expect(bilanAjout(["a"], [])).toEqual({ nouveaux: 0, misAJour: 0 });
  });
  it("un identifiant répété dans le fichier ne compte qu’une fois", () => {
    expect(bilanAjout([], [{ id: "x" }, { id: "x" }])).toEqual({ nouveaux: 1, misAJour: 0 });
  });
});
