import { describe, expect, it } from "vitest";
import { analyser, boite } from "./chemin";
import { escaliers, LISSAGE_CORPUS, lisserTrace } from "./lissage";

// Disque de rayon 40 vectorisé « pixel par pixel » : un contour en marches d’escalier.
function disquePixellise(r: number): string {
  const pts: [number, number][] = [];
  for (let a = 0; a < 360; a += 1) {
    const x = Math.round(50 + r * Math.cos((a * Math.PI) / 180));
    const y = Math.round(50 + r * Math.sin((a * Math.PI) / 180));
    const p = pts[pts.length - 1];
    if (p && p[0] !== x && p[1] !== y) pts.push([x, p[1]]); // marche : d’abord horizontal, puis vertical
    if (!p || p[0] !== x || p[1] !== y) pts.push([x, y]);
  }
  return "M" + pts.map(([x, y]) => `${x} ${y}`).join("L") + "Z";
}

describe("lissage des tracés pixellisés", () => {
  it("repère les marches d’escalier et les retire en gardant la forme", () => {
    const d = disquePixellise(40);
    expect(escaliers(analyser(d), 100).part).toBeGreaterThan(0.3);
    const r = lisserTrace(d, "0 0 100 100");
    expect(r.lisse).toBe(true);
    const cmds = analyser(r.d);
    expect(escaliers(cmds, 100).part).toBeLessThan(0.02);
    expect(cmds.length).toBeLessThan(analyser(d).length / 2);
    const b = boite(cmds);
    expect(Math.abs(b.l - 80)).toBeLessThan(2);
    expect(Math.abs(b.h - 80)).toBeLessThan(2);
  });

  it("garde les vrais coins d’un carré", () => {
    const r = lisserTrace("M10 10L90 10L90 90L10 90Z" + disquePixellise(5).replace(/M50/, "M50"), "0 0 100 100");
    const b = boite(analyser(r.d));
    expect(b.x).toBeLessThan(10.6);
    expect(b.x + b.l).toBeGreaterThan(89.4);
  });

  it("laisse tel quel un tracé sans marches", () => {
    const d = "M10 10C40 0 60 0 90 10L50 90Z";
    expect(lisserTrace(d, "0 0 100 100")).toEqual({ d, lisse: false });
  });
});

describe("lissage du corpus", () => {
  it("retire les poussières et allège un contour tremblé sans le déplacer", () => {
    // cercle de rayon 300 au contour tremblé (±0,6), plus une poussière de 1 px
    const pts: string[] = [];
    for (let a = 0; a < 720; a++) {
      const r = 300 + (a % 2 ? 0.6 : -0.6);
      pts.push(`${Math.round(400 + r * Math.cos((a * Math.PI) / 360))} ${Math.round(400 + r * Math.sin((a * Math.PI) / 360))}`);
    }
    const d = "M" + pts.join("L") + "ZM10 10L11 10L11 11Z";
    const r = lisserTrace(d, "0 0 800 800", LISSAGE_CORPUS);
    expect(r.lisse).toBe(true);
    expect(r.d.length).toBeLessThan(d.length / 2);
    const b = boite(analyser(r.d));
    expect(b.x).toBeGreaterThan(95); // la poussière est partie
    expect(Math.abs(b.l - 600)).toBeLessThan(3);
  });
});

describe("écriture relative", () => {
  it("se relit aux mêmes points, en entiers comme en dixièmes", async () => {
    const { ecrireRelatif } = await import("./lissage");
    const c: [number, number][][] = [[[10.04, 5], [20.26, 5.5], [15, -3.33]], [[0.5, 0.5], [1.2, 0.5], [1.2, 1.9]]];
    for (const q of [1, 10]) {
      const d = ecrireRelatif(c, q);
      const pts = analyser(d).filter((k) => k.t !== "Z").map((k) => [(k as { x: number }).x, (k as { y: number }).y]);
      const attendu = c.flat().map(([x, y]) => [Math.round(x * q) / q, Math.round(y * q) / q]);
      pts.forEach(([x, y], i) => {
        expect(x).toBeCloseTo(attendu[i][0], 6);
        expect(y).toBeCloseTo(attendu[i][1], 6);
      });
    }
  });
});
