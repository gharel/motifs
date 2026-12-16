import { describe, expect, it } from "vitest";
import { friseAuHasard, graine, tatouageAuHasard, trier, type Candidat } from "./hasard";
import { dimensions, PIECE_VIDE, ZONES, type PieceTatouage, type ZoneCorps } from "./tatouage";

const types = ["figure-humaine", "visage-yeux", "animal", "geometrique", "objet", "vegetal"];
const reserve: Candidat[] = Array.from({ length: 40 }, (_, i) => ({ id: `m${i}`, vb: { x: 0, y: 0, l: 40 + (i % 7) * 15, h: 60 }, type: types[i % types.length] }));
let n = 0;
const ident = (p: string) => `${p}-${++n}`;

describe("graine", () => {
  it("le même tirage pour la même graine, un autre pour une autre", () => {
    const a = graine(7), b = graine(7), c = graine(8);
    const ta = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(ta);
    expect(c()).not.toBe(ta[0]);
    for (const v of ta) expect(v >= 0 && v < 1).toBe(true);
  });
});

describe("friseAuHasard", () => {
  it("un à quatre motifs de la réserve", () => {
    for (let s = 1; s < 40; s++) {
      const f = friseAuHasard(reserve, graine(s));
      expect(f.sequence.length).toBeGreaterThanOrEqual(1);
      expect(f.sequence.length).toBeLessThanOrEqual(4);
      for (const id of f.sequence) expect(reserve.some((c) => c.id === id)).toBe(true);
    }
  });
});

describe("qualité du tirage", () => {
  const de = (id: string, plus: Partial<Candidat>): Candidat => ({ id, vb: { x: 0, y: 0, l: 60, h: 60 }, type: "geometrique", ...plus });
  it("pas d’aplat plein", () => {
    const r = [...Array.from({ length: 8 }, (_, i) => de(`a${i}`, {})), de("noir", { plein: true })];
    expect(trier(r, false).some((c) => c.id === "noir")).toBe(false);
  });
  it("une seule technique par frise et par pièce", () => {
    const r = [...Array.from({ length: 30 }, (_, i) => de(`p${i}`, { techniques: ["petroglyphe"] })), ...Array.from({ length: 30 }, (_, i) => de(`g${i}`, { techniques: ["gravure"] }))];
    for (let s = 1; s < 30; s++) {
      expect(new Set(friseAuHasard(r, graine(s)).sequence.map((id) => id[0])).size).toBe(1);
      const p = tatouageAuHasard(PIECE_VIDE, r, graine(s), ident);
      expect(new Set([...p.bandes.flatMap((b) => b.sequence), ...p.panneaux.flatMap((q) => [q.motif!, ...(q.autres ?? [])])].map((id) => id[0])).size).toBe(1);
    }
  });
  it("une figure n’est jamais posée la tête en bas", () => {
    const r = Array.from({ length: 30 }, (_, i) => de(`f${i}`, { type: "figure-humaine" }));
    for (let s = 1; s < 40; s++) {
      expect(["translation", "miroir"]).toContain(friseAuHasard(r, graine(s)).symetrie);
      const p = tatouageAuHasard(PIECE_VIDE, r, graine(s), ident);
      for (const x of [...p.bandes.map((b) => b.symetrie), ...p.panneaux.map((q) => q.alterne ?? "translation")]) expect(["translation", "miroir"]).toContain(x);
      for (const q of p.panneaux) expect(q.rotation).toBe(0);
    }
  });
});

describe("tatouageAuHasard", () => {
  it("les panneaux couvrent la pièce : moins d’un cinquième du déroulé, écarts compris, reste sans bande ni panneau", () => {
    for (const zone of Object.keys(ZONES) as ZoneCorps[])
      for (let s = 1; s <= 25; s++) {
        const p = tatouageAuHasard({ ...PIECE_VIDE, ...ZONES[zone].defaut, zone }, reserve, graine(s), ident);
        const { l, h } = dimensions(p);
        const pris = p.bandes.reduce((t, b) => t + b.hauteur * l, 0) + p.panneaux.reduce((t, q) => t + q.hauteur * q.largeur, 0);
        expect(pris / (l * h)).toBeGreaterThan(0.8);
      }
  });
  const zones = Object.keys(ZONES) as ZoneCorps[];
  it("sur chaque zone : tout dans le déroulé, bandes sans chevauchement, des panneaux, jusqu’en bas", () => {
    for (const zone of zones)
      for (let s = 1; s <= 25; s++) {
        const base: PieceTatouage = { ...PIECE_VIDE, ...ZONES[zone].defaut, zone };
        const p = tatouageAuHasard(base, reserve, graine(s), ident);
        const { l, h } = dimensions(p);
        expect(p.bandes.length).toBeGreaterThanOrEqual(2);
        expect(p.panneaux.length).toBeGreaterThanOrEqual(1);
        const bas = Math.max(...p.bandes.map((b) => b.y + b.hauteur), ...p.panneaux.map((q) => q.y + q.hauteur));
        expect(bas).toBeGreaterThan(h - 3);
        for (const b of p.bandes) {
          expect(b.y).toBeGreaterThanOrEqual(0);
          expect(b.y + b.hauteur).toBeLessThanOrEqual(h + 0.01);
          expect(b.sequence.length).toBeGreaterThan(0);
        }
        const tri = [...p.bandes].sort((a, b) => a.y - b.y);
        for (let i = 1; i < tri.length; i++) expect(tri[i].y).toBeGreaterThanOrEqual(tri[i - 1].y + tri[i - 1].hauteur);
        for (const q of p.panneaux) {
          expect(q.x).toBeGreaterThanOrEqual(0);
          expect(q.x + q.largeur).toBeLessThanOrEqual(l + 0.01);
          expect(q.motif).toBeTruthy();
          // Un panneau ne déborde sur aucune bande.
          for (const b of p.bandes) expect(q.y + q.hauteur <= b.y + 0.5 || q.y >= b.y + b.hauteur - 0.5).toBe(true);
        }
        // Les panneaux d’une même rangée ne se recouvrent pas.
        for (const a of p.panneaux)
          for (const b of p.panneaux)
            if (a !== b && a.y === b.y) expect(a.x + a.largeur <= b.x + 0.5 || b.x + b.largeur <= a.x + 0.5).toBe(true);
      }
  });
  it("reproductible : la même graine donne la même pièce", () => {
    let k = 0, m = 0;
    const p1 = tatouageAuHasard(PIECE_VIDE, reserve, graine(3), (x) => `${x}${++k}`);
    const p2 = tatouageAuHasard(PIECE_VIDE, reserve, graine(3), (x) => `${x}${++m}`);
    expect(p2).toEqual(p1);
  });
});
