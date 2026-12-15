// Test de données (spec 004 et 014) : chaque motif a son relevé, sa source, un statut d’usage connu et un tracé lisible ;
// aucun sens sans source ; chaque donnée d’essence renvoie à une référence de sa fiche.

import { describe, expect, it } from "vitest";
import { analyser, boite } from "../coeur/chemin";
import type { Motif, Source } from "../types";
import sources from "./sources.json";
import usages from "./usages.json";
import essencesJson from "./essences.json";
import { AIRES, motifsDeFrise, ORDRE_AIRES, REGIONS, TOUTES_AIRES } from "../corpus";
import { ZONES } from "../vues/carte-aires";

const parFichier = import.meta.glob<Motif[]>("./{marquises,polynesie,nouvelle-caledonie,vanuatu,palaos,carolines,papouasie-nouvelle-guinee,detroit-de-torres,salomon,nauru,iles-marshall,nouvelle-zelande,rotuma,fidji,tuvalu,kiribati,tonga,samoa,tokelau,niue,iles-cook,hawai,rapa-nui}.json", { eager: true, import: "default" });
const parAire = Object.fromEntries(Object.entries(parFichier).map(([f, l]) => [f.replace(/^\.\/|\.json$/g, ""), l]));
const SOURCES = sources as Record<string, Source>;
const tous = Object.values(parAire).flat();
const TYPES = ["figure-humaine", "visage-yeux", "animal", "vegetal", "objet", "geometrique"];
const SUPPORTS = ["tatouage", "bois", "pierre", "bambou", "tapa", "sable", "os", "autre"];
const TECHNIQUES = ["tatouage", "sculpture", "gravure", "petroglyphe", "peinture", "sable"];

// Photographies détourées (spec 020), lues en données pour en vérifier la taille.
const PHOTOS = Object.fromEntries(
  Object.entries(import.meta.glob<string>("../../public/photos/*.webp", { eager: true, query: "?inline", import: "default" })).map(([f, url]) => [
    f.replace("../../public/", ""),
    url,
  ]),
);

/** Largeur et hauteur d’une image WebP (formats VP8X, VP8L et VP8), depuis son adresse en données. */
function tailleWebp(url: string): [number, number] {
  const o = Uint8Array.from(atob(url.split(",")[1]), (c) => c.charCodeAt(0));
  const u24 = (i: number) => o[i] | (o[i + 1] << 8) | (o[i + 2] << 16);
  const u16 = (i: number) => o[i] | (o[i + 1] << 8);
  const morceau = String.fromCharCode(...o.slice(12, 16));
  if (morceau === "VP8X") return [1 + u24(24), 1 + u24(27)];
  if (morceau === "VP8L") {
    const b = (o[21] | (o[22] << 8) | (o[23] << 16) | (o[24] << 24)) >>> 0;
    return [1 + (b & 0x3fff), 1 + ((b >>> 14) & 0x3fff)];
  }
  return [u16(26) & 0x3fff, u16(28) & 0x3fff];
}

describe("corpus", () => {
  it("au moins une aire relevée", () => {
    expect(tous.length).toBeGreaterThan(0);
  });

  it("chaque aire prévue a sa place : zone de carte, nom, couleur (spec 021)", () => {
    for (const a of TOUTES_AIRES) {
      expect(ZONES[a], `zone de carte ${a}`).toBeDefined();
      expect(AIRES[a].nom).toBeTruthy();
      expect(AIRES[a].couleur).toBe(`var(--aire-${a})`);
    }
    for (const a of Object.keys(parAire)) expect(TOUTES_AIRES).toContain(a);
  });

  it("identifiants uniques", () => {
    const ids = tous.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  // une aire peut être vide (ses seuls relevés étaient des silhouettes, retirées) : rien à vérifier
  for (const [aire, liste] of Object.entries(parAire).filter(([, l]) => l.length)) {
    describe(aire, () => {
      it.each(liste.map((m) => [m.id, m] as const))("%s : champs, source, usage, tracé", (_id, m) => {
        expect(m.aire, "chaque motif dans le fichier de son aire").toBe(aire);
        expect(m.nom.trim()).not.toBe("");
        if (m.sansNom) expect(m.dires.filter((d) => d.nature === "traduction"), "pas de traduction sans nom").toHaveLength(0);
        expect(TYPES).toContain(m.type);
        expect(m.supports.length).toBeGreaterThan(0);
        for (const s of m.supports) expect(SUPPORTS).toContain(s);
        // Technique obligatoire (spec 019).
        expect(m.techniques?.length, "au moins une technique").toBeGreaterThan(0);
        for (const t of m.techniques ?? []) expect(TECHNIQUES).toContain(t);
        // Photographie détourée (spec 020) : le fichier existe et a les proportions du tracé.
        if (m.image) expect(["dessin", "gravure"], `${m.id} : image`).toContain(m.image);
        if (m.image) expect(m.photo, `${m.id} : image sans photo`).toBeTruthy();
        if (m.photo) {
          expect(m.photo).toBe(`photos/${m.id}.webp`);
          expect(PHOTOS[m.photo], m.photo).toBeDefined();
          const [l, h] = tailleWebp(PHOTOS[m.photo]);
          const [, , vl, vh] = m.trace.viewBox.split(/[\s,]+/).map(Number);
          expect(Math.abs(l / h - vl / vh) / (vl / vh)).toBeLessThan(0.02);
        }
        expect(Object.keys(usages)).toContain(m.usage);
        expect(m.usage).not.toBe("personnel");
        // Chaque aire a son propre texte d’usage (spec 021), pas celui d’une autre aire par défaut.
        const u = (usages as Record<string, { titres: Record<string, string>; textes: Record<string, string> }>)[m.usage];
        expect(u.titres[m.aire], `titre d’usage ${m.usage} pour ${m.aire}`).toBeTruthy();
        expect(u.textes[m.aire], `texte d’usage ${m.usage} pour ${m.aire}`).toBeTruthy();
        expect(m.licenceTrace).toBe("CC BY 4.0");
        // Relevé : une source connue et une référence précise.
        expect(SOURCES[m.releve.source], `source ${m.releve.source}`).toBeDefined();
        expect(m.releve.planche || m.releve.figure || m.releve.page).toBeTruthy();
        // Aucun sens sans source.
        for (const d of m.dires) {
          expect(["traduction", "rapporte"]).toContain(d.nature);
          expect(d.texte.trim()).not.toBe("");
          expect(SOURCES[d.source], `source du dire ${d.source}`).toBeDefined();
        }
        // Tracé : viewBox à 4 nombres, chemin lisible et non vide, dans la viewBox.
        const vb = m.trace.viewBox.split(/[\s,]+/).map(Number);
        expect(vb).toHaveLength(4);
        expect(vb.every(Number.isFinite)).toBe(true);
        const cmds = analyser(m.trace.d);
        expect(cmds.length).toBeGreaterThan(3);
        const b = boite(cmds);
        expect(b.x).toBeGreaterThanOrEqual(vb[0] - 1);
        expect(b.y).toBeGreaterThanOrEqual(vb[1] - 1);
        expect(b.x + b.l).toBeLessThanOrEqual(vb[0] + vb[2] + 1);
        expect(b.y + b.h).toBeLessThanOrEqual(vb[1] + vb[3] + 1);
        expect(["evenodd", "nonzero"]).toContain(m.trace.remplissage);
        // Jamais « tribal ».
        expect(JSON.stringify(m).toLowerCase()).not.toContain("tribal");
      });
    });
  }

  it("chaque source a auteur, titre, année et statut", () => {
    for (const s of Object.values(SOURCES)) {
      expect(s.auteur && s.titre && s.annee && s.statut).toBeTruthy();
    }
  });
});

interface Ref {
  source: number;
}
interface Essence {
  id: string;
  nomLatin: string;
  noms: (Ref & { nom: string })[];
  densite?: Ref | null;
  durete?: Ref | null;
  usages?: (Ref & { texte: string })[] | null;
  protection?: (Ref | null) | Ref[];
  sources: { n: number; titre: string; url?: string }[];
  images?: { vue: string; fichier: string; auteur: string; licence: string; source: string }[];
}

describe("essences", () => {
  const essences = essencesJson as unknown as Essence[];
  it.each(essences.map((e) => [e.id, e] as const))("%s : chaque donnée renvoie à une référence de la fiche", (_id, e) => {
    const n = new Set(e.sources.map((s) => s.n));
    const refs: Ref[] = [...e.noms, ...(e.usages ?? [])];
    if (e.densite) refs.push(e.densite);
    if (e.durete) refs.push(e.durete);
    for (const r of refs) expect(n.has(r.source), `${e.id} : référence ${r.source}`).toBe(true);
    for (const s of e.sources) expect(s.titre).toBeTruthy();
    expect(e.nomLatin).toBeTruthy();
  });
  // Spec 024 : au plus une image par vue, fichier présent, licence libre (jamais NC ni ND), auteur et page d’origine.
  const fichiersEssences = new Set(Object.keys(import.meta.glob("../../public/essences/*.webp")).map((f) => f.split("/").pop()));
  it.each(essences.map((e) => [e.id, e] as const))("%s : images libres, une par vue", (_id, e) => {
    const vues = new Set<string>();
    for (const i of e.images ?? []) {
      expect(["arbre", "feuille", "ecorce", "bois"]).toContain(i.vue);
      expect(vues.has(i.vue), `${e.id} : deux images pour ${i.vue}`).toBe(false);
      vues.add(i.vue);
      expect(fichiersEssences.has(i.fichier), `${e.id} : ${i.fichier} absent de public/essences/`).toBe(true);
      expect(i.licence).toMatch(/^(Domaine public|CC0( 1\.0)?|CC BY(-SA)? [0-9.]+( [A-Za-z]+)?)$/);
      expect(i.auteur).toBeTruthy();
      expect(i.source).toMatch(/^https:\/\//);
    }
  });
});

describe("régions et frise décorative (spec 025)", () => {
  it("chaque aire du corpus appartient à une seule région", () => {
    for (const a of TOUTES_AIRES) expect(REGIONS.filter((r) => r.aires.includes(a)).length, a).toBe(1);
  });
  it("la frise décorative prend un motif par aire", () => {
    const f = motifsDeFrise();
    expect(new Set(f.map((m) => m.aire)).size).toBe(f.length);
    expect(f.length).toBe(ORDRE_AIRES.length);
    for (const m of f) expect(m.trace.d).toBeTruthy();
  });
});

describe("numéros (num)", () => {
  const unique = (nums: unknown[], quoi: string) => {
    for (const n of nums) {
      expect(Number.isInteger(n) && (n as number) > 0, `${quoi} : num entier positif`).toBe(true);
    }
    expect(new Set(nums).size, `${quoi} : num uniques`).toBe(nums.length);
  };

  it("chaque motif du corpus a un num entier, unique sur tout le corpus", () => {
    unique(tous.map((m) => m.num), "motifs");
  });

  it("chaque essence a un num entier, unique", () => {
    unique((essencesJson as { num?: number }[]).map((e) => e.num), "essences");
  });
});
