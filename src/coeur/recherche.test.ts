import { describe, expect, it } from "vitest";
import type { Motif } from "../types";
import { FILTRES_VIDES, filtrer, normaliser } from "./recherche";

const base = (p: Partial<Motif>): Motif => ({
  id: "x",
  nom: "x",
  autresNoms: [],
  aire: "marquises",
  type: "geometrique",
  supports: ["tatouage"],
  dires: [],
  releve: { source: "handy-1922" },
  objets: [],
  usage: "patrimoine-vivant",
  licenceTrace: "CC BY 4.0",
  trace: { viewBox: "0 0 1 1", d: "M0 0Z", remplissage: "evenodd" },
  ...p,
});

const pakiei = base({ id: "a", techniques: ["tatouage", "gravure"], nom: "pakiei", ile: "Ua Pou", type: "animal", dires: [{ nature: "traduction", texte: "crabe", original: "crab", source: "handy-1922", page: 25 }] });
const poii = base({ id: "b", nom: "po’i’i", ile: "Ua Pou" });
const kanak = base({ id: "c", nom: "flèche", aire: "nouvelle-caledonie", supports: ["bois"], type: "objet", techniques: ["sculpture"] });
const mien = base({ id: "d", nom: "Ma tortue", personnel: true, aire: "autre" });
const tous = [pakiei, poii, kanak, mien];

describe("normaliser", () => {
  it("retire accents, casse, okina et apostrophes", () => {
    expect(normaliser("Po’i’i")).toBe("poii");
    expect(normaliser("ʻUa Huka")).toBe("ua huka");
    expect(normaliser("Flèche FAÎTIÈRE")).toBe("fleche faitiere");
    expect(normaliser("vai me'ama")).toBe("vai meama");
  });
});

describe("filtrer", () => {
  it("« poii » trouve « po’i’i », « crabe » trouve pakiei", () => {
    expect(filtrer(tous, { ...FILTRES_VIDES, texte: "poii" }).map((m) => m.id)).toEqual(["b"]);
    expect(filtrer(tous, { ...FILTRES_VIDES, texte: "crabe" }).map((m) => m.id)).toEqual(["a"]);
    expect(filtrer(tous, { ...FILTRES_VIDES, texte: "CRAB" }).map((m) => m.id)).toEqual(["a"]);
  });
  it("cherche aussi sur l’île", () => {
    expect(filtrer(tous, { ...FILTRES_VIDES, texte: "ua pou" }).map((m) => m.id)).toEqual(["a", "b"]);
  });
  it("filtre par langue du nom, sans les motifs sans nom (badge de la fiche)", () => {
    const l = [base({ id: "m", langue: "marquisien" }), base({ id: "n", langue: "marquisien", sansNom: true }), base({ id: "o", langue: "maori" })];
    expect(filtrer(l, { ...FILTRES_VIDES, langue: "marquisien" }).map((m) => m.id)).toEqual(["m"]);
  });
  it("combine les filtres", () => {
    expect(filtrer(tous, { ...FILTRES_VIDES, aire: "marquises", type: "animal" }).map((m) => m.id)).toEqual(["a"]);
    expect(filtrer(tous, { ...FILTRES_VIDES, support: "bois" }).map((m) => m.id)).toEqual(["c"]);
    expect(filtrer(tous, { ...FILTRES_VIDES, aire: "marquises", ile: "Ua Pou", texte: "po" }).map((m) => m.id)).toEqual(["a", "b"]);
  });
  it("filtre par technique ; un motif personnel, sans technique, en sort (spec 019)", () => {
    expect(filtrer(tous, { ...FILTRES_VIDES, technique: "sculpture" }).map((m) => m.id)).toEqual(["c"]);
    expect(filtrer(tous, { ...FILTRES_VIDES, technique: "gravure" }).map((m) => m.id)).toEqual(["a"]);
    expect(filtrer(tous, { ...FILTRES_VIDES, technique: "tatouage", aire: "nouvelle-caledonie" })).toEqual([]);
    expect(filtrer(tous, { ...FILTRES_VIDES, technique: "tatouage" }).map((m) => m.id)).not.toContain("d");
  });
  it("sépare la bibliothèque publique et la mienne", () => {
    expect(filtrer(tous, { ...FILTRES_VIDES, bibliotheque: "mienne" }).map((m) => m.id)).toEqual(["d"]);
    expect(filtrer(tous, { ...FILTRES_VIDES, bibliotheque: "publique" })).toHaveLength(3);
  });
});

describe("recherche par numéro", () => {
  const a = base({ id: "n1", nom: "alpha", num: 412 });
  const b = base({ id: "n2", nom: "beta", num: 3, personnel: true, aire: "autre" });
  const liste = [a, b];
  it("trouve un motif par son numéro", () => {
    for (const q of ["412", "n° 412", "#412"]) expect(filtrer(liste, { ...FILTRES_VIDES, texte: q })).toEqual([a]);
  });
  it("distingue les motifs personnels par le préfixe « perso »", () => {
    expect(filtrer(liste, { ...FILTRES_VIDES, texte: "perso 3" })).toEqual([b]);
    expect(filtrer(liste, { ...FILTRES_VIDES, texte: "3" })).toEqual([]);
  });
});
