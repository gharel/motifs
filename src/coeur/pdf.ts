// Écriture de PDF sans bibliothèque (ADR 0005). Unités de travail : millimètres, origine en haut
// à gauche, y vers le bas (comme le SVG) ; la conversion en points se fait dans la matrice de page.

export const PT_PAR_MM = 72 / 25.4;

const n = (v: number) => {
  const r = Math.round(v * 1000) / 1000;
  return Object.is(r, -0) ? "0" : String(r);
};

// WinAnsiEncoding : caractères au-delà de Latin-1 qui ont un code dans la table.
const WINANSI: Record<string, number> = {
  "€": 0x80, "‚": 0x82, "ƒ": 0x83, "„": 0x84, "…": 0x85, "†": 0x86, "‡": 0x87, "ˆ": 0x88, "‰": 0x89, "Š": 0x8a, "‹": 0x8b, "Œ": 0x8c, "Ž": 0x8e,
  "‘": 0x91, "’": 0x92, "“": 0x93, "”": 0x94, "•": 0x95, "–": 0x96, "—": 0x97, "˜": 0x98, "™": 0x99, "š": 0x9a, "›": 0x9b, "œ": 0x9c, "ž": 0x9e, "Ÿ": 0x9f,
};

/** Texte en octets WinAnsi (chaîne d’octets), échappé pour une chaîne littérale PDF. */
export function texteWinAnsi(texte: string): string {
  let sortie = "";
  for (const c of texte.normalize("NFC")) {
    let code: number;
    if (c === " " || c === " ") code = 0xa0;
    else if (c === "ʻ" || c === "ʼ") code = 0x92; // okina : apostrophe dans le PDF seulement
    else if (WINANSI[c] !== undefined) code = WINANSI[c];
    else {
      const p = c.codePointAt(0) ?? 63;
      code = p < 256 && !(p >= 0x80 && p < 0xa0) ? p : 63; // « ? » pour l’inconnu
    }
    const ch = String.fromCharCode(code);
    sortie += ch === "\\" || ch === "(" || ch === ")" ? `\\${ch}` : ch;
  }
  return sortie;
}

// Largeurs Helvetica (1/1000 em) pour centrer ou aligner à droite ; approximation pour les autres.
const LARGEURS: Record<string, number> = {
  " ": 278, "!": 278, "(": 333, ")": 333, ",": 278, "-": 333, ".": 278, "/": 278, ":": 278, ";": 278, "’": 222, "'": 191, "«": 556, "»": 556,
  "0": 556, "1": 556, "2": 556, "3": 556, "4": 556, "5": 556, "6": 556, "7": 556, "8": 556, "9": 556,
  a: 556, b: 556, c: 500, d: 556, e: 556, f: 278, g: 556, h: 556, i: 222, j: 222, k: 500, l: 222, m: 833, n: 556, o: 556, p: 556, q: 556, r: 333, s: 500, t: 278, u: 556, v: 500, w: 722, x: 500, y: 500, z: 500,
  A: 667, B: 667, C: 722, D: 722, E: 667, F: 611, G: 778, H: 722, I: 278, J: 500, K: 667, L: 556, M: 833, N: 722, O: 778, P: 667, Q: 778, R: 722, S: 667, T: 611, U: 722, V: 667, W: 944, X: 667, Y: 667, Z: 611,
};

export function largeurTexte(texte: string, taille: number): number {
  let total = 0;
  for (const c of texte.normalize("NFD").replace(/[̀-ͯ]/g, "")) total += LARGEURS[c] ?? 556;
  return (total / 1000) * taille;
}

export class PagePdf {
  readonly ops: string[] = [];
  constructor(
    readonly largeur: number,
    readonly hauteur: number,
  ) {}

  /** Ajoute des opérateurs bruts (coordonnées en mm, repère haut-gauche). */
  brut(...ops: string[]): this {
    this.ops.push(...ops);
    return this;
  }
  sauver(): this {
    return this.brut("q");
  }
  restaurer(): this {
    return this.brut("Q");
  }
  gris(niveau: number, trait = false): this {
    return this.brut(`${n(niveau)} ${trait ? "G" : "g"}`);
  }
  rgb(r: number, v: number, b: number, trait = false): this {
    return this.brut(`${n(r)} ${n(v)} ${n(b)} ${trait ? "RG" : "rg"}`);
  }
  epaisseur(mm: number): this {
    return this.brut(`${n(mm)} w`);
  }
  pointilles(motif: number[]): this {
    return this.brut(`[${motif.map(n).join(" ")}] 0 d`);
  }
  ligne(x1: number, y1: number, x2: number, y2: number): this {
    return this.brut(`${n(x1)} ${n(y1)} m ${n(x2)} ${n(y2)} l S`);
  }
  rectangle(x: number, y: number, l: number, h: number, operation: "S" | "f" | "B" = "S"): this {
    return this.brut(`${n(x)} ${n(y)} ${n(l)} ${n(h)} re ${operation}`);
  }
  /** Chemin déjà converti en opérateurs (voir chemin.ts, versPdf). */
  chemin(ops: string, operation: "f*" | "f" | "S" | "B*" | "W* n" | "W n"): this {
    return this.brut(ops, operation);
  }
  /** Texte Helvetica ; y est la ligne de base. */
  texte(x: number, y: number, taille: number, contenu: string, alignement: "gauche" | "centre" | "droite" = "gauche", gras = false): this {
    const l = largeurTexte(contenu, taille);
    const x0 = alignement === "centre" ? x - l / 2 : alignement === "droite" ? x - l : x;
    // La matrice de page retourne l’axe y : on le retourne à nouveau pour le texte.
    return this.brut(`BT /${gras ? "F2" : "F1"} ${n(taille)} Tf 1 0 0 -1 ${n(x0)} ${n(y)} Tm (${texteWinAnsi(contenu)}) Tj ET`);
  }
}

export interface InfosPdf {
  titre: string;
  auteur?: string;
  sujet?: string;
}

export class DocumentPdf {
  readonly pages: PagePdf[] = [];
  constructor(readonly infos: InfosPdf) {}

  page(largeurMm: number, hauteurMm: number): PagePdf {
    const p = new PagePdf(largeurMm, hauteurMm);
    this.pages.push(p);
    return p;
  }

  /** Rend le fichier en octets. */
  produire(): Uint8Array {
    const objets: string[] = [];
    const ajouter = (contenu: string) => {
      objets.push(contenu);
      return objets.length; // numéro d’objet
    };
    // 1 catalogue, 2 arbre des pages, 3 et 4 polices, 5 infos ; pages ensuite.
    ajouter("<< /Type /Catalog /Pages 2 0 R >>");
    ajouter(""); // rempli plus bas
    ajouter("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
    ajouter("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
    const date = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);
    ajouter(
      `<< /Title (${texteWinAnsi(this.infos.titre)}) /Author (${texteWinAnsi(this.infos.auteur ?? "")}) /Subject (${texteWinAnsi(this.infos.sujet ?? "")}) /Creator (Motifs) /Producer (Motifs) /CreationDate (D:${date}Z) >>`,
    );
    const kids: number[] = [];
    for (const p of this.pages) {
      const k = PT_PAR_MM;
      const flux = [`${n(k)} 0 0 ${n(-k)} 0 ${n(p.hauteur * k)} cm`, "1 J 1 j", ...p.ops].join("\n");
      const numFlux = ajouter(`<< /Length ${flux.length} >>\nstream\n${flux}\nendstream`);
      const numPage = ajouter(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(p.largeur * k)} ${n(p.hauteur * k)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${numFlux} 0 R >>`,
      );
      kids.push(numPage);
    }
    objets[1] = `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(" ")}] /Count ${kids.length} >>`;

    let sortie = "%PDF-1.4\n%\xe2\xe3\xcf\xd3\n";
    const decalages: number[] = [];
    objets.forEach((o, i) => {
      decalages.push(sortie.length);
      sortie += `${i + 1} 0 obj\n${o}\nendobj\n`;
    });
    const xref = sortie.length;
    sortie += `xref\n0 ${objets.length + 1}\n0000000000 65535 f \n`;
    for (const d of decalages) sortie += `${String(d).padStart(10, "0")} 00000 n \n`;
    sortie += `trailer\n<< /Size ${objets.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    const octets = new Uint8Array(sortie.length);
    for (let i = 0; i < sortie.length; i++) octets[i] = sortie.charCodeAt(i) & 0xff;
    return octets;
  }
}
