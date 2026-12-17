import { describe, expect, it } from "vitest";
import type { MonMotif } from "../types";
import { cleEntree, cleMotif, FILTRES_PERSO_VIDES, filtrerPerso, lettre, nomEntree, regrouper, sourcePerso, trier, triCatalogue } from "./entrees";

const m = (id: string, nom: string, extra: Partial<MonMotif> = {}) =>
  ({ id, nom, autresNoms: [], aire: "marquises", type: "geometrique", note: "", modifie: "2026-12-01", ...extra }) as MonMotif;

describe("entrées (spec 028)", () => {
  it("clé d’entrée : sans le numéro de dessin pour Te Patutiki, inchangée sinon", () => {
    expect(cleEntree("perso-patutiki-t1-p028-r0-d3")).toBe("perso-patutiki-t1-p028-r0");
    expect(cleEntree("perso-abc-123")).toBe("perso-abc-123");
    expect(cleEntree("mq-handy-01")).toBe("mq-handy-01");
  });

  it("pétroglyphes privés : les motifs de référence d’une catégorie font une entrée ; le carnet n’est pas regroupé", () => {
    expect(cleEntree("perso-petro-sm2007-c03-d2")).toBe("perso-petro-sm2007-c03");
    expect(cleEntree("perso-petro-sm2007-c11")).toBe("perso-petro-sm2007-c11");
    expect(cleEntree("perso-carnet-p5573-d2")).toBe("perso-carnet-p5573-d2");
    expect(sourcePerso("perso-petro-sm2007-c03-d2")).toBe("petroglyphes");
    expect(sourcePerso("perso-petro-lifou-p01-a")).toBe("photos");
    expect(sourcePerso("perso-photos6-poteau-tortue")).toBe("photos");
    expect(cleEntree("perso-petro-lifou-figure-d3")).toBe("perso-petro-lifou-figure");
    expect(sourcePerso("perso-bambou-ld1951-f4")).toBe("bambous");
    expect(sourcePerso("perso-raymond-p01-o0")).toBe("croquis");
    expect(sourcePerso("perso-photos4-tiki-cristo")).toBe("photos");
    expect(sourcePerso("perso-abc-123")).toBe("releves");
  });

  it("corpus : même aire et même nom, toutes sources, sans accents ni espaces ; jamais entre aires", () => {
    const k = (id: string, nom: string, aire = "marquises") => cleMotif({ id, nom, aire });
    expect(k("mq-handy-1", "Kea")).toBe(k("mq-steinen-2", "kea"));
    expect(k("mq-handy-3", "Mata hoata")).toBe(k("mq-steinen-4", "matahoata"));
    expect(k("mq-x", "Tiki")).not.toBe(k("nz-x", "Tiki", "nouvelle-zelande"));
    expect(cleMotif({ id: "perso-1", nom: "Kea", aire: "marquises", personnel: true })).toBe("perso-1");
    const r = regrouper([{ id: "a", nom: "Kea", aire: "marquises" }, { id: "b", nom: "Poii", aire: "marquises" }, { id: "c", nom: "kéa", aire: "marquises" }]);
    expect(r.map((e) => e.variantes.map((v) => v.id))).toEqual([["a", "c"], ["b"]]);
  });

  it("nom d’entrée sans le numéro final", () => {
    expect(nomEntree("Manu (3)")).toBe("Manu");
    expect(nomEntree("Ipu (ouvert)")).toBe("Ipu (ouvert)");
  });

  it("regroupe les variantes dans l’ordre de première apparition", () => {
    const r = regrouper([m("perso-patutiki-t1-p028-r0-d1", "A (2)"), m("x", "X"), m("perso-patutiki-t1-p028-r0-d0", "A (1)"), m("perso-patutiki-t1-p028-r1-d0", "B")]);
    expect(r.map((e) => [e.motif.id, e.variantes.length])).toEqual([
      ["perso-patutiki-t1-p028-r0-d1", 2],
      ["x", 1],
      ["perso-patutiki-t1-p028-r1-d0", 1],
    ]);
  });

  it("source et lettre", () => {
    expect(sourcePerso("perso-patutiki-t2-p047-r0-d0")).toBe("patutiki-2");
    expect(sourcePerso("perso-patutiki-t1-p047-r0-d0")).toBe("patutiki-1");
    expect(sourcePerso("perso-lu8-x")).toBe("releves");
    expect(lettre("ènana")).toBe("E");
    expect(lettre("’Ua")).toBe("U");
    expect(lettre("…")).toBe("#");
  });

  it("filtre par texte (nom français, note, sans accents), source, lettre, type", () => {
    const liste = [
      m("perso-patutiki-t1-p030-r0-d0", "Hai", { autresNoms: ["Raie « Hai »"], note: "talisman protecteur", type: "animal" }),
      m("perso-patutiki-t2-p031-r0-d0", "Ènana", { autresNoms: ["Homme"], type: "figure-humaine" }),
      m("perso-1", "Mon relevé"),
    ];
    const f = (x: Partial<typeof FILTRES_PERSO_VIDES>) => filtrerPerso(liste, { ...FILTRES_PERSO_VIDES, ...x }).map((y) => y.nom);
    expect(f({ texte: "raie" })).toEqual(["Hai"]);
    expect(f({ texte: "PROTECTEUR" })).toEqual(["Hai"]);
    expect(f({ texte: "enana" })).toEqual(["Ènana"]);
    expect(f({ source: "releves" })).toEqual(["Mon relevé"]);
    expect(f({ lettre: "E" })).toEqual(["Ènana"]);
    expect(f({ type: "animal" })).toEqual(["Hai"]);
  });

  it("tris : récents, nom, ordre du livre (relevés à la fin)", () => {
    const liste = [
      m("perso-1", "Zèbre", { modifie: "2026-12-10" }),
      m("perso-patutiki-t2-p031-r0-d0", "Ani (1)", { modifie: "2026-12-01" }),
      m("perso-patutiki-t1-p100-r1-d0", "Manu (1)", { modifie: "2026-12-02" }),
      m("perso-patutiki-t1-p028-r0-d10", "Aa niho (11)", { modifie: "2026-12-03" }),
      m("perso-patutiki-t1-p028-r0-d2", "Aa niho (3)", { modifie: "2026-12-03" }),
    ];
    expect(trier(liste, "recents")[0].nom).toBe("Zèbre");
    expect(trier(liste, "nom").map((x) => x.nom)).toEqual(["Aa niho (3)", "Aa niho (11)", "Ani (1)", "Manu (1)", "Zèbre"]);
    expect(trier(liste, "livre").map((x) => x.nom)).toEqual(["Aa niho (3)", "Aa niho (11)", "Manu (1)", "Ani (1)", "Zèbre"]);
  });

  it("tri par numéro : croissant, corpus avant Mes motifs, sans numéro à la fin", () => {
    const liste = [
      m("perso-b", "B", { num: 1, personnel: true }),
      m("c-12", "C", { num: 12 }),
      m("c-sans", "S"),
      m("c-2", "D", { num: 2 }),
      m("c-100", "E", { num: 100 }),
      m("perso-a", "A", { personnel: true }),
    ];
    expect(trier(liste, "num").map((x) => x.id)).toEqual(["c-2", "c-12", "c-100", "c-sans", "perso-b", "perso-a"]);
    expect(liste[0].id).toBe("perso-b"); // la liste d’origine n’est pas modifiée
    expect(triCatalogue("num")).toBe("num");
    expect(triCatalogue("n’importe quoi")).toBe("defaut");
    expect(triCatalogue(null)).toBe("defaut");
  });
});
