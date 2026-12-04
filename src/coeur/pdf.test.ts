import { describe, expect, it } from "vitest";
import { DocumentPdf, largeurTexte, texteWinAnsi } from "./pdf";

const lire = (o: Uint8Array) => Array.from(o, (c) => String.fromCharCode(c)).join("");

describe("texteWinAnsi", () => {
  it("encode les accents, l’apostrophe et les guillemets français, échappe les parenthèses", () => {
    expect(texteWinAnsi("é’«»(x)")).toBe("\xe9\x92\xab\xbb\\(x\\)");
    expect(texteWinAnsi("ʻokina")).toBe("\x92okina");
    expect(texteWinAnsi("50 mm")).toBe("50\xa0mm");
  });
  it("mesure un texte", () => {
    expect(largeurTexte("ii", 10)).toBeCloseTo(4.44);
  });
});

describe("DocumentPdf", () => {
  it("produit un fichier valide : pages, tailles, table des références", () => {
    const doc = new DocumentPdf({ titre: "Gabarit pakiei" });
    doc.page(210, 297).texte(10, 20, 10, "Feuille 1-1").brut("0 0 m 10 10 l S");
    doc.page(297, 210).rectangle(10, 10, 50, 50, "f");
    const s = lire(doc.produire());
    expect(s.startsWith("%PDF-1.4")).toBe(true);
    expect(s.trimEnd().endsWith("%%EOF")).toBe(true);
    expect(s).toContain("/Count 2");
    expect(s).toContain("/MediaBox [0 0 595.276 841.89]");
    expect(s).toContain("/MediaBox [0 0 841.89 595.276]");
    // chaque décalage de la table pointe sur « n 0 obj »
    const xref = Number(/startxref\n(\d+)/.exec(s)![1]);
    const lignes = s.slice(xref).split("\n").slice(3);
    lignes.slice(0, 5).forEach((l, i) => {
      const d = Number(l.slice(0, 10));
      expect(s.slice(d, d + 10)).toMatch(new RegExp(`^${i + 1} 0 obj`));
    });
    // longueur de flux exacte
    const m = /<< \/Length (\d+) >>\nstream\n/.exec(s)!;
    const debut = m.index + m[0].length;
    expect(s.slice(debut + Number(m[1]), debut + Number(m[1]) + 10)).toBe("\nendstream");
  });
});
