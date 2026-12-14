import { describe, expect, it } from "vitest";
import type { MonMotif } from "../types";
import { aRetirer, chiffrer, dechiffrer, estPrive, MotDePasseIncorrect } from "./prive";

const motif = (id: string, nom = id) => ({ id, nom }) as MonMotif;

describe("contenu privé (spec 027)", () => {
  it("rend le contenu chiffré avec le bon mot de passe", async () => {
    const contenu = { mesMotifs: [motif("perso-patutiki-a", "Aa niho")] };
    const octets = await chiffrer(contenu, "cheval agrafe tonnerre", 1000);
    expect(new TextDecoder().decode(octets)).not.toContain("Aa niho");
    expect(await dechiffrer(octets, "cheval agrafe tonnerre")).toEqual(contenu);
  });

  it("refuse un mauvais mot de passe", async () => {
    const octets = await chiffrer({ a: 1 }, "bon", 1000);
    await expect(dechiffrer(octets, "mauvais")).rejects.toBeInstanceOf(MotDePasseIncorrect);
  });

  it("refuse un fichier étranger", async () => {
    await expect(dechiffrer(new TextEncoder().encode("{\"application\":\"motifs\"} ".repeat(4)), "x")).rejects.toThrow("pas un contenu privé");
  });

  it("deux chiffrements du même contenu diffèrent (sel et vecteur au hasard)", async () => {
    const [a, b] = await Promise.all([chiffrer({ a: 1 }, "m", 1000), chiffrer({ a: 1 }, "m", 1000)]);
    expect(Array.from(a)).not.toEqual(Array.from(b));
  });

  it("ne retire que les motifs du contenu privé", () => {
    expect(aRetirer([motif("perso-1"), motif("perso-patutiki-a"), motif("perso-patutiki-b")])).toEqual(["perso-patutiki-a", "perso-patutiki-b"]);
  });

  it("retire aussi les pétroglyphes protégés, et seulement le contenu privé", () => {
    expect(aRetirer([motif("perso-petro-sm2007-c01-d1"), motif("perso-mien-1"), motif("perso-patutiki-a")])).toEqual(["perso-petro-sm2007-c01-d1", "perso-patutiki-a"]);
    expect(estPrive("perso-petro-x")).toBe(true);
    expect(estPrive("perso-petroglyphe")).toBe(false);
    expect(estPrive("perso-bambou-ld1951-f4")).toBe(true);
  });

  it("protège aussi les carnets de croquis et les relevés de photos", () => {
    for (const id of ["perso-carnet-p5558-o0", "perso-raymond-p01-o0", "perso-casse-ra5a0906", "perso-tatou-kaipeka4-bande", "perso-photos2-mur-croix", "perso-photos5-niku-mollet"]) expect(estPrive(id)).toBe(true);
    expect(estPrive("perso-photos-x")).toBe(false);
  });
});
