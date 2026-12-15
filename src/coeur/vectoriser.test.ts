import { describe, expect, it } from "vitest";
import { analyser, boite } from "./chemin";
import { vectoriser } from "./vectoriser";

describe("vectoriser", () => {
  it("un carré troué donne une forme et son trou, en pair-impair, recalée à l’origine", () => {
    const l = 60, h = 50;
    const m = new Uint8Array(l * h);
    for (let y = 10; y < 40; y++) for (let x = 15; x < 45; x++) m[y * l + x] = 1;
    for (let y = 20; y < 30; y++) for (let x = 25; x < 35; x++) m[y * l + x] = 0;
    const r = vectoriser(m, l, h)!;
    expect(r).not.toBeNull();
    expect(r.d.match(/m/gi)).toHaveLength(2);
    expect(r.d).toMatch(/^[mlcz0-9 .-]+$/); // écriture relative, lissée (spec 033)
    const b = boite(analyser(r.d));
    expect(b.l).toBeGreaterThan(28);
    expect(b.l).toBeLessThan(33);
    expect(b.x).toBeGreaterThanOrEqual(1);
    expect(b.x).toBeLessThanOrEqual(3);
    const [, , vl, vh] = r.viewBox.split(" ").map(Number);
    expect(vl).toBeGreaterThanOrEqual(b.l);
    expect(vh).toBeGreaterThanOrEqual(b.h);
  });
  it("encre touchant le bord : tracée quand même", () => {
    const m = new Uint8Array(20 * 20).fill(1);
    expect(vectoriser(m, 20, 20)).not.toBeNull();
  });
  it("image vide : rien", () => {
    expect(vectoriser(new Uint8Array(400), 20, 20)).toBeNull();
  });
});
