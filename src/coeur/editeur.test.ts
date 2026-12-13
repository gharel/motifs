import { describe, expect, it } from "vitest";
import { IDENTITE } from "./chemin";
import {
  boiteForme,
  contoursDeTrace,
  dLocal,
  enPoints,
  Historique,
  inverse,
  lireEdition,
  type Forme,
  rotation,
  simplifier,
  symetriques,
  TAILLE,
  toucher,
  translation,
} from "./editeur";
import { multiplier, appliquer } from "./chemin";

const base = { id: "f", creux: false, m: IDENTITE };
const proche = (a: number, b: number, e = 1e-6) => expect(Math.abs(a - b)).toBeLessThan(e);

describe("éditeur vectoriel (spec 031)", () => {
  it("matrices : inverse, translation, rotation autour d’un point", () => {
    const m = multiplier(translation(30, -5), rotation(Math.PI / 3, 500, 500));
    const [x, y] = appliquer(multiplier(inverse(m), m), 123, 456);
    proche(x, 123);
    proche(y, 456);
    const [rx, ry] = appliquer(rotation(Math.PI / 2, 500, 500), 600, 500);
    proche(rx, 500);
    proche(ry, 600);
  });

  it("formes calculées : anneau en deux contours, rectangle arrondi, polygone et étoile, spirale", () => {
    const anneau: Forme = { ...base, genre: "ellipse", rx: 100, ry: 100, interieur: 0.5 };
    expect(dLocal(anneau).match(/M/g)).toHaveLength(2);
    const disque: Forme = { ...base, genre: "ellipse", rx: 100, ry: 60, interieur: 0 };
    expect(dLocal(disque).match(/M/g)).toHaveLength(1);
    const b = boiteForme({ ...disque, m: translation(500, 500) });
    proche(b.x, 400, 0.5);
    proche(b.l, 200, 0.5);
    proche(b.h, 120, 0.5);
    const rect: Forme = { ...base, genre: "rectangle", l: 200, h: 100, rayon: 20 };
    const br = boiteForme(rect);
    proche(br.l, 200, 0.5);
    proche(br.h, 100, 0.5);
    const etoile: Forme = { ...base, genre: "polygone", cotes: 5, r: 100, etoile: 0.4 };
    expect(enPoints(etoile).genre).toBe("contour");
    expect((enPoints(etoile) as { anneaux: number[][][] }).anneaux[0]).toHaveLength(10);
    const spirale: Forme = { ...base, genre: "spirale", tours: 3, r: 200, epaisseur: 12 };
    const bs = boiteForme(spirale);
    expect(bs.l).toBeGreaterThan(360);
    expect(bs.l).toBeLessThan(430);
  });

  it("toucher : dedans d’une forme pleine, pas dans le trou d’un anneau ; près d’un trait épais", () => {
    const anneau: Forme = { ...base, genre: "ellipse", rx: 100, ry: 100, interieur: 0.5, m: translation(500, 500) };
    expect(toucher(anneau, 580, 500, 0)).toBe(true);
    expect(toucher(anneau, 500, 500, 0)).toBe(false);
    expect(toucher(anneau, 700, 500, 0)).toBe(false);
    const trait: Forme = { ...base, genre: "trait", points: [[0, 0], [100, 0]], epaisseur: 20, ferme: false };
    expect(toucher(trait, 50, 9, 0)).toBe(true);
    expect(toucher(trait, 50, 15, 0)).toBe(false);
    expect(toucher(trait, 50, 15, 6)).toBe(true);
  });

  it("symétries : miroir vertical, les deux miroirs, répétition autour du centre", () => {
    const f: Forme = { ...base, genre: "ellipse", rx: 20, ry: 20, interieur: 0, m: translation(300, 400) };
    const v = symetriques(f, { miroir: "vertical", rotation: 1 });
    expect(v).toHaveLength(2);
    const cx = (g: Forme) => boiteForme(g).x + boiteForme(g).l / 2;
    proche(cx(v[1]), TAILLE - 300, 1e-3);
    expect(new Set(v.map((g) => g.groupe)).size).toBe(1);
    expect(symetriques(f, { miroir: "deux", rotation: 1 })).toHaveLength(4);
    const r = symetriques(f, { miroir: "aucun", rotation: 6 });
    expect(r).toHaveLength(6);
    expect(new Set(r.map((g) => g.id)).size).toBe(6);
    expect(symetriques(f, { miroir: "aucun", rotation: 1 })).toEqual([f]);
  });

  it("découpe un tracé en contours, trous rattachés, et le recadre dans le plan de travail", () => {
    // Un carré percé et un petit carré à part, viewBox 0 0 200 100.
    const trace = { viewBox: "0 0 200 100", d: "M0 0L100 0L100 100L0 100ZM25 25L75 25L75 75L25 75ZM150 40L170 40L170 60L150 60Z", remplissage: "evenodd" as const };
    const formes = contoursDeTrace(trace);
    expect(formes).toHaveLength(2);
    expect((formes[0] as { anneaux: unknown[] }).anneaux).toHaveLength(2);
    for (const f of formes) {
      const b = boiteForme(f);
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.l).toBeLessThanOrEqual(TAILLE);
    }
    // Le centre du trou n’est pas de l’encre, le bord du carré si.
    const [g] = formes;
    const b = boiteForme(g);
    expect(toucher(g, b.x + b.l / 2, b.y + b.h / 2, 0)).toBe(false);
    expect(toucher(g, b.x + 2, b.y + 2, 0)).toBe(true);
  });

  it("simplifie une ligne trop dense sans perdre ses coins", () => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 100; i++) pts.push([i, 0]);
    for (let i = 1; i <= 100; i++) pts.push([100, i]);
    const s = simplifier(pts, 0.5);
    expect(s).toEqual([[0, 0], [100, 0], [100, 100]]);
  });

  it("annuler et rétablir, nouvelle action efface le futur, au moins 50 pas", () => {
    const h = new Historique<number>(0);
    h.pousser(1);
    h.pousser(2);
    expect(h.annuler()).toBe(1);
    expect(h.annuler()).toBe(0);
    expect(h.annuler()).toBe(null);
    expect(h.retablir()).toBe(1);
    h.pousser(5);
    expect(h.retablir()).toBe(null);
    for (let i = 0; i < 60; i++) h.pousser(i + 10);
    let n = 0;
    while (h.annuler() !== null) n++;
    expect(n).toBeGreaterThanOrEqual(50);
  });

  it("lit une édition enregistrée et refuse ce qui n’en est pas une", () => {
    const e = { version: 1, formes: [{ ...base, genre: "rectangle", l: 10, h: 10, rayon: 0 }] };
    expect(lireEdition(JSON.parse(JSON.stringify(e)))?.formes).toHaveLength(1);
    expect(lireEdition({ version: 2, formes: [] })).toBe(null);
    expect(lireEdition({ version: 1, formes: [{ genre: "inconnu" }] })).toBe(null);
    expect(lireEdition(null)).toBe(null);
  });
});
