import { describe, expect, it } from "vitest";
import { aReviser, decoderFrise, duree, encoderFrise, lireDuree, mmVersPx, repondre, totalMinutes } from "./divers";
import { lireTexte, verifier } from "./sauvegarde";
import { appliquerH, binariser, homographie, retirerTaches, seuilOtsu, zone } from "./image";

describe("calibrage", () => {
  it("convertit les mm en pixels CSS d’après la carte", () => {
    expect(mmVersPx(85.6, 324)).toBeCloseTo(324);
    expect(mmVersPx(50, 342.4)).toBeCloseTo(200);
  });
});

describe("heures", () => {
  it("additionne et écrit les durées", () => {
    expect(totalMinutes([{ id: "a", date: "2026-12-02", minutes: 195 }, { id: "b", date: "2026-11-27", minutes: 240 }])).toBe(435);
    expect(duree(435)).toBe("7 h 15");
    expect(duree(120)).toBe("2 h");
    expect(duree(45)).toBe("45 min");
  });
  it("lit une durée saisie", () => {
    expect(lireDuree("1 h 30")).toBe(90);
    expect(lireDuree("1h05")).toBe(65);
    expect(lireDuree("1,5 h")).toBe(90);
    expect(lireDuree("45 min")).toBe(45);
    expect(lireDuree("abc")).toBeNull();
  });
});

describe("Leitner", () => {
  it("monte d’une boîte si su, revient à 1 sinon", () => {
    const a = repondre(undefined, true, "2026-12-04");
    expect(a).toEqual({ boite: 1, prochaine: "2026-12-04" });
    const b = repondre({ boite: 3, prochaine: "2026-12-04" }, true, "2026-12-04");
    expect(b).toEqual({ boite: 4, prochaine: "2026-12-11" });
    expect(repondre(b, false, "2026-12-11")).toEqual({ boite: 1, prochaine: "2026-12-11" });
  });
  it("sert les cartes dues puis les nouvelles", () => {
    const etats = { a: { boite: 2, prochaine: "2026-12-04" }, b: { boite: 1, prochaine: "2026-12-03" }, c: { boite: 1, prochaine: "2026-12-09" } };
    expect(aReviser(["a", "b", "c", "d"], etats, "2026-12-04")).toEqual(["b", "a", "d"]);
  });
});

describe("lien de partage", () => {
  const corpus = (id: string) => id.startsWith("mq-");
  it("aller-retour, sans les motifs personnels", () => {
    const { requete, retires } = encoderFrise({ sequence: ["mq-a", "perso-1", "mq-b"], hauteur: 40, espacement: 4, repetitions: 6, symetrie: "miroir", filets: 2, negatif: true }, corpus);
    expect(retires).toBe(1);
    expect(requete).not.toContain("perso");
    expect(decoderFrise(requete, corpus)).toEqual({ sequence: ["mq-a", "mq-b"], hauteur: 40, espacement: 4, repetitions: 6, symetrie: "miroir", filets: 2, negatif: true });
  });
  it("borne les valeurs et refuse un lien vide", () => {
    expect(decoderFrise("m=mq-a&h=99999&s=autre", corpus)).toMatchObject({ hauteur: 1000, symetrie: "translation" });
    expect(decoderFrise("m=inconnu", corpus)).toBeNull();
  });
});

describe("sauvegarde", () => {
  const bon = { format: 1, application: "motifs", date: "2026-12-04", mesMotifs: [{ id: "p1", nom: "Tortue", trace: { d: "M0 0L1 1Z" } }], frises: [], pieces: [{ id: "x", nom: "Tiki" }], photos: [{ id: "f", date: "", type: "image/webp", donnees: "data:image/webp;base64,AAAA" }] };
  it("accepte un fichier correct (aller-retour)", () => {
    const v = lireTexte(JSON.stringify(bon));
    expect(v.ok).toBe(true);
  });
  it("refuse un fichier invalide en disant pourquoi", () => {
    expect(lireTexte("pas du json")).toEqual({ ok: false, raison: expect.stringContaining("JSON") });
    expect(verifier({ ...bon, application: "autre" })).toMatchObject({ ok: false });
    expect(verifier({ ...bon, format: 2 })).toEqual({ ok: false, raison: expect.stringContaining("plus récente") });
    expect(verifier({ ...bon, mesMotifs: [{ id: "p", nom: "x", trace: { d: "M0" } }] })).toEqual({ ok: false, raison: expect.stringContaining("abîmé") });
    expect(verifier({ ...bon, photos: [{ id: "f", donnees: "http://ailleurs" }] })).toMatchObject({ ok: false });
  });
});

describe("image", () => {
  it("binarise et retire les petites taches, bouche les petits trous", () => {
    // 6 × 4 : une tache isolée d’un pixel, un bloc de 3 × 3 avec un trou d’un pixel au centre
    const gris = new Uint8Array([
      255, 255, 255, 255, 255, 255,
      0, 255, 0, 0, 0, 255,
      255, 255, 0, 255, 0, 255,
      255, 255, 0, 0, 0, 255,
    ]);
    const m = binariser(gris, 140);
    const n = retirerTaches(m, 6, 4, 2);
    expect(n[6]).toBe(0); // tache retirée
    expect(n[2 * 6 + 3]).toBe(1); // trou bouché
    expect(n[8]).toBe(1);
  });
  it("trouve un seuil d’Otsu entre deux niveaux", () => {
    const s = seuilOtsu(new Uint8Array([10, 10, 10, 240, 240, 240]));
    expect(s).toBeGreaterThan(10);
    expect(s).toBeLessThanOrEqual(240);
  });
  it("remplit une zone fermée", () => {
    const m = new Uint8Array([1, 1, 1, 1, 0, 1, 1, 1, 1]);
    expect(zone(m, 3, 3, 1, 1)).toEqual([4]);
  });
  it("homographie : les quatre coins tombent juste", () => {
    const de: [number, number][] = [[0, 0], [100, 0], [100, 50], [0, 50]];
    const vers: [number, number][] = [[10, 20], [200, 5], [210, 160], [0, 140]];
    const h = homographie(de, vers);
    de.forEach((p, i) => {
      const [x, y] = appliquerH(h, ...p);
      expect(x).toBeCloseTo(vers[i][0], 6);
      expect(y).toBeCloseTo(vers[i][1], 6);
    });
  });
});
