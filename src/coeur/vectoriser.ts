// Vectorisation sur l’appareil (ADR 0004) : masque noir et blanc → un chemin pair-impair, lissé comme le corpus.
// Mêmes réglages que la chaîne de relevé (outils/releves/vectoriser.mjs).

import { LISSAGE_CORPUS, lisserTrace } from "./lissage";
import ImageTracer from "imagetracerjs";
import { analyser, boite, versSvg } from "./chemin";
import { masqueVersRgba } from "./image";

const REGLAGES = {
  numberofcolors: 2,
  colorsampling: 0,
  pal: [
    { r: 0, g: 0, b: 0, a: 255 },
    { r: 255, g: 255, b: 255, a: 255 },
  ],
  ltres: 1,
  qtres: 1,
  pathomit: 12,
  rightangleenhance: true,
  blurradius: 0,
  linefilter: true,
};

interface Segment {
  type: "L" | "Q";
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  x3?: number;
  y3?: number;
}
interface CheminTrace {
  segments: Segment[];
  isholepath: boolean;
  holechildren: number[];
}

const r = (v: number) => Math.round(v);

function sousChemin(p: CheminTrace): string {
  const s = p.segments;
  let d = `M${r(s[0].x1)} ${r(s[0].y1)}`;
  for (const g of s) d += g.type === "L" ? `L${r(g.x2)} ${r(g.y2)}` : `Q${r(g.x2)} ${r(g.y2)} ${r(g.x3!)} ${r(g.y3!)}`;
  return `${d}Z`;
}

/** Tracé d’un masque (1 = encre) : chemin SVG et viewBox serrée autour de l’encre (marge de 2 px). */
export function vectoriser(masque: Uint8Array, largeur: number, hauteur: number): { d: string; viewBox: string } | null {
  // Un cadre blanc d’un pixel évite que l’encre touchant le bord soit prise pour le fond.
  const L = largeur + 2, H = hauteur + 2;
  const cadre = new Uint8Array(L * H);
  for (let y = 0; y < hauteur; y++) cadre.set(masque.subarray(y * largeur, (y + 1) * largeur), (y + 1) * L + 1);
  const td = ImageTracer.imagedataToTracedata({ width: L, height: H, data: masqueVersRgba(cadre) }, REGLAGES) as { layers: CheminTrace[][] };
  const couche = td.layers[0] ?? [];
  const morceaux: string[] = [];
  for (const p of couche) {
    if (p.isholepath || !p.segments.length) continue;
    let d = sousChemin(p);
    for (const h of p.holechildren) if (couche[h]?.segments.length) d += sousChemin(couche[h]);
    morceaux.push(d);
  }
  if (!morceaux.length) return null;
  const brut = morceaux.join("");
  const b = boite(analyser(brut));
  const x0 = Math.floor(b.x) - 2, y0 = Math.floor(b.y) - 2;
  const l = Math.ceil(b.l) + 4, h = Math.ceil(b.h) + 4;
  // Recaler à l’origine : coordonnées entières, pour un tracé comme ceux du corpus.
  const decale = brut.replace(/([MLQ])([^MLQZ]+)/g, (_t, c: string, nombres: string) => {
    const v = nombres.trim().split(/\s+/).map(Number);
    return c + v.map((n, i) => String(i % 2 === 0 ? n - x0 : n - y0)).join(" ");
  });
  // même lissage que le corpus : pas de marches de pixels, pas de poussières, des courbes souples (spec 033)
  const viewBox = `0 0 ${l} ${h}`;
  return { d: lisserTrace(decale, viewBox, LISSAGE_CORPUS).d, viewBox };
}

/** Chemins d’un fichier SVG importé : tous les <path>, <polygon>, <rect>, <circle>, <ellipse>, en absolu. */
export function cheminsDeSvg(texte: string): { d: string; viewBox: string; regle: "evenodd" | "nonzero" } | null {
  const doc = new DOMParser().parseFromString(texte, "image/svg+xml");
  if (doc.querySelector("parsererror")) return null;
  const morceaux: string[] = [];
  let evenodd = false;
  for (const el of Array.from(doc.querySelectorAll("path, polygon, polyline, rect, circle, ellipse"))) {
    if (el.closest("defs, clipPath, mask")) continue;
    const a = (n: string) => Number(el.getAttribute(n) ?? 0);
    let d = "";
    if (el.tagName === "path") d = el.getAttribute("d") ?? "";
    else if (el.tagName === "polygon" || el.tagName === "polyline") {
      const p = (el.getAttribute("points") ?? "").trim().split(/[\s,]+/).map(Number);
      for (let i = 0; i + 1 < p.length; i += 2) d += `${i ? "L" : "M"}${p[i]} ${p[i + 1]}`;
      if (el.tagName === "polygon") d += "Z";
    } else if (el.tagName === "rect") {
      const x = a("x"), y = a("y"), l = a("width"), h = a("height");
      d = `M${x} ${y}H${x + l}V${y + h}H${x}Z`;
    } else {
      const cx = a("cx"), cy = a("cy");
      const rx = el.tagName === "circle" ? a("r") : a("rx"), ry = el.tagName === "circle" ? a("r") : a("ry");
      d = `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`;
    }
    if (!d) continue;
    if ((el.getAttribute("fill-rule") ?? getComputedFillRule(el)) === "evenodd") evenodd = true;
    // Les transformations des éléments ne sont pas reprises : un SVG « aplati » est attendu.
    morceaux.push(versSvg(analyser(d)));
  }
  if (!morceaux.length) return null;
  const tout = morceaux.join("");
  const b = boite(analyser(tout));
  if (!b.l || !b.h) return null;
  const m = Math.max(b.l, b.h) * 0.01;
  return { d: tout, viewBox: `${(b.x - m).toFixed(2)} ${(b.y - m).toFixed(2)} ${(b.l + 2 * m).toFixed(2)} ${(b.h + 2 * m).toFixed(2)}`, regle: evenodd ? "evenodd" : "nonzero" };
}

function getComputedFillRule(el: Element): string | null {
  const style = el.getAttribute("style") ?? "";
  const m = /fill-rule\s*:\s*(evenodd|nonzero)/.exec(style);
  return m ? m[1] : (el.parentElement ? getComputedFillRule(el.parentElement) : null);
}
