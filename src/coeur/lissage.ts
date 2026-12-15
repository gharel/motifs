// Lissage des tracés pixellisés : un contour vectorisé pixel par pixel garde ses marches d’escalier
// (petits côtés horizontaux et verticaux à angle droit), visibles dès qu’on agrandit le motif.
// On repère ces marches, on lisse le contour à l’échelle du pixel en gardant les vrais coins,
// puis on retire les points inutiles. Un tracé sans marches est rendu tel quel.
import { aplatir, analyser, versRelatif, type Commande } from "./chemin";

type Pt = [number, number];

/** Taille du pixel source et part des sommets en marche d’escalier. */
export function escaliers(cmds: Commande[], taille: number): { part: number; pixel: number } {
  const court = Math.max(2.5, taille * 0.006);
  let n = 0, esc = 0;
  const longueurs: number[] = [];
  for (const l of polygones(cmds)) {
    n += l.length;
    for (let i = 0; i < l.length; i++) {
      const a = l[(i + l.length - 1) % l.length], b = l[i], c = l[(i + 1) % l.length];
      const u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]];
      const lu = Math.hypot(u[0], u[1]), lv = Math.hypot(v[0], v[1]);
      if (lu && lv && lu <= court && lv <= court && axe(u) && axe(v) && u[0] * v[0] + u[1] * v[1] === 0) {
        esc++;
        longueurs.push(lu, lv);
      }
    }
  }
  longueurs.sort((x, y) => x - y);
  return { part: n ? esc / n : 0, pixel: longueurs.length ? Math.max(1, longueurs[Math.floor(longueurs.length / 4)]) : 1 };
}

const axe = (w: number[]) => w[0] === 0 || w[1] === 0;

/** Sommets de chaque sous-chemin (extrémités des segments et des courbes), sans répéter le premier. */
function polygones(cmds: Commande[]): Pt[][] {
  const res: Pt[][] = [];
  let cur: Pt[] = [];
  const fin = () => {
    if (cur.length > 2) {
      const [a, b] = [cur[0], cur[cur.length - 1]];
      if (a[0] === b[0] && a[1] === b[1]) cur.pop();
      res.push(cur);
    }
    cur = [];
  };
  for (const c of cmds) {
    if (c.t === "M") { fin(); cur.push([c.x, c.y]); }
    else if (c.t !== "Z") cur.push([c.x, c.y]);
    else fin();
  }
  fin();
  return res;
}

/** Rééchantillonne un polygone fermé à pas régulier. */
function reechantillonner(p: Pt[], pas: number): Pt[] {
  const res: Pt[] = [];
  let reste = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let t = reste;
    while (t < l) {
      res.push([a[0] + ((b[0] - a[0]) * t) / l, a[1] + ((b[1] - a[1]) * t) / l]);
      t += pas;
    }
    reste = t - l;
  }
  return res;
}

/** Douglas-Peucker sur un polygone fermé (coupé à ses deux points les plus éloignés). */
function simplifier(p: Pt[], tol: number): Pt[] {
  if (p.length < 4) return p;
  let j = 0, dmax = -1;
  for (let i = 1; i < p.length; i++) {
    const d = Math.hypot(p[i][0] - p[0][0], p[i][1] - p[0][1]);
    if (d > dmax) { dmax = d; j = i; }
  }
  const dp = (q: Pt[]): Pt[] => {
    const garde = new Uint8Array(q.length);
    garde[0] = garde[q.length - 1] = 1;
    const pile: [number, number][] = [[0, q.length - 1]];
    while (pile.length) {
      const [s, e] = pile.pop()!;
      const [ax, ay] = q[s], [bx, by] = q[e];
      const L = Math.hypot(bx - ax, by - ay) || 1e-9;
      let k = -1, m = tol;
      for (let i = s + 1; i < e; i++) {
        const d = Math.abs((bx - ax) * (ay - q[i][1]) - (ax - q[i][0]) * (by - ay)) / L;
        if (d > m) { m = d; k = i; }
      }
      if (k >= 0) { garde[k] = 1; pile.push([s, k], [k, e]); }
    }
    return q.filter((_, i) => garde[i]);
  };
  const a = dp(p.slice(0, j + 1)), b = dp([...p.slice(j), p[0]]);
  return [...a, ...b.slice(1, -1)];
}

/** Lisse un polygone pixellisé : moyenne gaussienne à l’échelle du pixel, moins forte aux vrais coins. */
function lisserPolygone(p: Pt[], pixel: number, force = 1.1, tolerance = 0.3): Pt[] {
  const pas = pixel / 2;
  const q = reechantillonner(p, pas);
  const n = q.length;
  if (n < 8) return p;
  const sigma = force * pixel / pas, R = Math.ceil(3 * sigma);
  const noyau = Array.from({ length: 2 * R + 1 }, (_, k) => Math.exp(-((k - R) ** 2) / (2 * sigma * sigma)));
  const somme = noyau.reduce((s, v) => s + v, 0);
  // vrai coin : la direction tourne de plus de 70° à l’échelle d’un pixel et demi ; une marche
  // d’escalier sur une pente, vue à cette échelle, ne tourne presque pas
  const W = Math.max(2, Math.round((1.5 * pixel) / pas));
  const coin = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = q[(i - W + n) % n], b = q[i], c = q[(i + W) % n];
    const u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]];
    const cos = (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]) || 1);
    coin[i] = cos < 0.35 ? 1 : 0;
  }
  // un coin protège son voisinage immédiat
  const prot = new Float64Array(n);
  const P = R;
  for (let i = 0; i < n; i++) if (coin[i]) for (let k = -P; k <= P; k++) prot[(i + k + n) % n] = Math.max(prot[(i + k + n) % n], 1 - Math.abs(k) / (P + 1));
  const res: Pt[] = [];
  for (let i = 0; i < n; i++) {
    let x = 0, y = 0;
    for (let k = -R; k <= R; k++) {
      const [px, py] = q[(i + k + n) % n];
      x += noyau[k + R] * px;
      y += noyau[k + R] * py;
    }
    x /= somme;
    y /= somme;
    const f = 1 - prot[i];
    res.push([q[i][0] + f * (x - q[i][0]), q[i][1] + f * (y - q[i][1])]);
  }
  return simplifier(res, tolerance * pixel);
}

export interface OptionsLissage {
  /** Part minimale de sommets en marche d’escalier pour intervenir (ignorée si `tous`). */
  seuil?: number;
  /** Lisser aussi les tracés sans marches : petites bosses, tremblés, points en trop. */
  tous?: boolean;
  /** Écart-type du lissage, en pixels source. */
  force?: number;
  /** Écart toléré à la simplification, en pixels source. */
  tolerance?: number;
  /** Contours plus petits que ce nombre de pixels de côté : poussières, retirées. */
  poussiere?: number;
}

/** Lisse un tracé (pixellisé, ou tous avec `tous`) ; sinon le rend tel quel. */
export function lisserTrace(d: string, viewBox: string, o: OptionsLissage | number = {}): { d: string; lisse: boolean } {
  const opt = typeof o === "number" ? { seuil: o } : o;
  const vb = viewBox.split(/[\s,]+/).map(Number);
  const taille = Math.max(vb[2], vb[3]);
  const cmds = analyser(d);
  const esc = escaliers(cmds, taille);
  if (!opt.tous && esc.part < (opt.seuil ?? 0.01)) return { d, lisse: false };
  // pixel source : la marche d’escalier si on en voit, sinon l’unité du relevé (au moins 1/1200 de sa taille)
  const pixel = esc.part >= 0.01 ? esc.pixel : Math.max(1, taille / 1200);
  // décimale seulement pour les très petits relevés : ailleurs, l’entier reste sous le pixel source
  const decimale = taille < 250;
  const n = (v: number) => (decimale ? String(Math.round(v * 10) / 10) : String(Math.round(v)));
  // chaque contour, aplati (les petites courbes du vectoriseur comprises), est lissé puis simplifié
  let sortie = "";
  for (const ligne of aplatir(cmds, 0.2)) {
    const pts = ligne.slice();
    const [a, b] = [pts[0], pts[pts.length - 1]];
    if (a[0] === b[0] && a[1] === b[1]) pts.pop();
    if (pts.length < 3) continue;
    if (opt.poussiere) {
      const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
      if (Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) < opt.poussiere * pixel) continue;
    }
    const l = lisserPolygone(pts, pixel, opt.force, opt.tolerance);
    if (l.length < 3) continue;
    sortie += `M${n(l[0][0])} ${n(l[0][1])}` + l.slice(1).map(([x, y]) => `L${n(x)} ${n(y)}`).join("") + "Z";
  }
  if (!sortie) return { d, lisse: false };
  // coordonnées entières : écriture relative, plus courte (ADR 0002, spec 022)
  if (!decimale) sortie = versRelatif(sortie);
  // sans marches à effacer, on ne garde le lissage que s’il allège le tracé
  if (esc.part < 0.01 && sortie.length > d.length) return { d, lisse: false };
  return { d: sortie, lisse: true };
}

/** Réglage retenu pour tout le corpus (spec 033). */
export const LISSAGE_CORPUS: OptionsLissage = { tous: true, force: 1.3, tolerance: 0.35, poussiere: 2.5 };
