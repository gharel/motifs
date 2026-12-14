import { describe, expect, it } from "vitest";
import { analyser } from "./chemin";
import { ajuster, couperLignes, gabaritPdf, mettreAEchelle, planchesPdf, type OptionsGabarit } from "./gabarit";
import { largeurTexte } from "./pdf";
import type { Dessin } from "./types-dessin";

const lire = (o: Uint8Array) => Array.from(o, (c) => String.fromCharCode(c)).join("");
const carre: Dessin = { largeur: 100, hauteur: 200, formes: [{ cmds: analyser("M0 0H100V200H0Z"), regle: "evenodd", couleur: "encre" }], traits: [], motifs: ["x"], titre: "carré" };
const o: OptionsGabarit = { format: "a4", orientation: "portrait", recouvrement: 10, style: "plein", epaisseurContour: 0.5, negatif: false, axes: true, pied: "pakiei · Marquises · Handy 1922, pl. XX, B, f" };

describe("mettreAEchelle", () => {
  it("multiplie les dimensions", () => {
    const d = mettreAEchelle(carre, 4.2, false);
    expect(d.largeur).toBeCloseTo(420);
    expect(d.hauteur).toBeCloseTo(840);
  });
  it("négatif d’un motif seul : fond plein avec marge, motif en réserve", () => {
    const d = mettreAEchelle(carre, 1, true, 5);
    expect([d.largeur, d.hauteur]).toEqual([110, 210]);
    expect(d.formes[0].fond).toBe(true);
    expect(d.formes[1].couleur).toBe("papier");
  });
});

describe("gabaritPdf", () => {
  it("une page de plan plus une page par feuille, au bon format", () => {
    const d = mettreAEchelle(carre, 2.1, false); // 210 × 420 mm
    const { octets, tuilage } = gabaritPdf(d, o, "carré");
    const s = lire(octets);
    expect(tuilage.feuilles.length).toBe(4); // 2 × 2 en A4 portrait
    expect(s).toContain(`/Count ${tuilage.feuilles.length + 1}`);
    expect(s.match(/\/MediaBox \[0 0 595.276 841.89\]/g)?.length).toBe(5);
    expect(s).toContain("(50 mm)");
    expect(s).toContain("Imprimer \xe0 100 % \\(taille r\xe9elle\\)");
    expect(s).toContain("Handy 1922, pl. XX, B, f");
    expect(s).toContain("re W n"); // découpe à la fenêtre
  });
  it("règle de 50 mm : 50 mm exactement en points", () => {
    const { octets } = gabaritPdf(carre, o, "carré");
    const s = lire(octets);
    // la règle est tracée de x à x + 50 en unités mm, la page est en mm × 72/25,4
    expect(s).toMatch(/10 \d+(\.\d+)? m 60 \d+(\.\d+)? l S/);
  });
});

describe("planches", () => {
  it("six cases par page A4", () => {
    const cases = Array.from({ length: 7 }, (_, i) => ({ titre: `m${i}`, legende: "Marquises · Handy 1922", dessin: carre }));
    expect(lire(planchesPdf(cases, "a4", "Planche"))).toContain("/Count 2");
  });
});

describe("ajuster", () => {
  it("coupe un texte trop long", () => {
    expect(ajuster("court", 3, 100)).toBe("court");
    const t = ajuster("un texte bien trop long pour la place disponible", 3, 30);
    expect(t.endsWith("…")).toBe(true);
  });
});

describe("couperLignes", () => {
  it("coupe un texte long aux espaces, chaque ligne tient dans la largeur, sans rien perdre", () => {
    const texte = "ka’ake · Marquises · Handy 1922, pl. XXIII, B, b ; mata hoata · Marquises · Handy 1922, pl. XXIII, B, a ; honu · Marquises";
    const lignes = couperLignes(texte, 2.6, 60);
    expect(lignes.length).toBeGreaterThan(1);
    expect(lignes.join(" ")).toBe(texte);
    for (const l of lignes) expect(largeurTexte(l, 2.6)).toBeLessThanOrEqual(60);
  });
});
