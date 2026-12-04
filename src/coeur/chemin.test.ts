import { describe, expect, it } from "vitest";
import { analyser, aplatir, boite, deformer, multiplier, transformer, versPdf, versSvg } from "./chemin";

describe("analyser", () => {
  it("lit M L Q Z en absolu (format d’imagetracerjs)", () => {
    const c = analyser("M 0 0 L 10 0 Q 10 10 0 10 Z");
    expect(c.map((x) => x.t)).toEqual(["M", "L", "C", "Z"]);
    const q = c[2] as Extract<(typeof c)[number], { t: "C" }>;
    // quadratique (10,0) → (10,10) → (0,10) : points de contrôle à 2/3
    expect(q.x1).toBeCloseTo(10);
    expect(q.y1).toBeCloseTo(20 / 3);
    expect(q.x2).toBeCloseTo(20 / 3);
    expect(q.y2).toBeCloseTo(10);
  });
  it("gère le relatif, H, V et les paires implicites après m", () => {
    expect(versSvg(analyser("m10 10 5 0 0 5 h-5 v-5z"))).toBe("M10 10L15 10L15 15L10 15L10 10Z");
  });
  it("convertit un arc en cubiques qui finissent au bon point", () => {
    const c = analyser("M0 0 A10 10 0 0 1 20 0");
    const fin = c[c.length - 1] as { x: number; y: number };
    expect(fin.x).toBeCloseTo(20);
    expect(fin.y).toBeCloseTo(0);
    expect(boite(c).h).toBeCloseTo(10, 0); // demi-cercle de rayon 10
  });
  it("refuse un chemin invalide", () => {
    expect(() => analyser("M 0 0 L 5")).toThrow();
    expect(() => analyser("12 4")).toThrow();
  });
});

describe("transformations", () => {
  it("compose et applique une matrice", () => {
    const m = multiplier([1, 0, 0, 1, 5, 0], [2, 0, 0, 2, 0, 0]);
    expect(versSvg(transformer(analyser("M1 1L2 2"), m))).toBe("M7 2L9 4");
  });
  it("écrit les opérateurs PDF", () => {
    expect(versPdf(analyser("M0 0L1 0Z"))).toBe("0 0 m\n1 0 l\nh");
  });
  it("aplatit et déforme en polygones fermés", () => {
    const carre = analyser("M0 0H10V10H0Z");
    expect(aplatir(carre)[0]).toHaveLength(5);
    const d = deformer(carre, (x, y) => [x * 2, y], 2);
    expect(boite(d).l).toBeCloseTo(20);
    expect(d[d.length - 1].t).toBe("Z");
  });
});
