import { describe, expect, it } from "vitest";
import { coderMasque, decoderMasque, tailleMasque, zonesDeMasque } from "./profondeurs";

describe("masque", () => {
  it("code et décode sans perte, même au-delà de 255 répétitions", () => {
    const m = new Uint8Array(1000);
    m.fill(2, 10, 700);
    m[900] = 3;
    expect(decoderMasque(coderMasque(m), 1000)).toEqual(m);
  });
  it("un texte illisible donne un masque vide", () => {
    expect(decoderMasque("@@@", 4)).toEqual(new Uint8Array(4));
  });
});

describe("zonesDeMasque", () => {
  it("fusionne les plages identiques d’une ligne à l’autre", () => {
    // 4 × 3, niveau 1 sur les colonnes 1-2 des trois lignes : un seul rectangle.
    const m = new Uint8Array([0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0]);
    const z = zonesDeMasque(m, 4, 3, 40, 30);
    expect(z).toHaveLength(1);
    expect(z[0].niveau).toBe(1);
    expect(z[0].cmds.filter((c) => c.t === "M")).toHaveLength(1);
    expect(z[0].cmds[0]).toEqual({ t: "M", x: 10, y: 0 });
    expect(z[0].cmds[2]).toEqual({ t: "L", x: 30, y: 30 });
  });
  it("un niveau par zone, rien pour le niveau 0", () => {
    const m = new Uint8Array([1, 2, 3, 0]);
    expect(zonesDeMasque(m, 4, 1, 4, 1).map((z) => z.niveau)).toEqual([1, 2, 3]);
  });
});

it("tailleMasque garde les proportions", () => {
  expect(tailleMasque(300, 150)).toEqual({ l: 600, h: 300 });
});
