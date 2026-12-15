// Lissage des tracés pixellisés : un contour vectorisé pixel par pixel garde ses marches d’escalier
// (petits côtés horizontaux et verticaux à angle droit), visibles dès qu’on agrandit le motif.
// On repère ces marches, on lisse le contour à l’échelle du pixel en gardant les vrais coins,
// puis on retire les points inutiles. Un tracé sans marches est rendu tel quel.
import { aplatir, analyser, type Commande } from "./chemin";

type Pt = [number, number];

/**
 * Taille du pixel source et part des sommets en marche d’escalier. Une marche : deux côtés courts,
 * presque horizontal et vertical, à angle presque droit, dont les virages alternent (gauche, droite…),
 * ce qui la distingue d’un vrai coin de motif. Tolère les marches déjà adoucies ou agrandies
 * (image source plus petite que le relevé : pixel de 3 unités ou plus).
 */
export function escaliers(cmds: Commande[], taille: number): { part: number; pixel: number } {
  const court = Math.max(2.5, taille * 0.05);
  let n = 0, esc = 0;
  const longueurs: number[] = [];
  const presqueAxe = (u: Pt) => {
    const l = Math.hypot(u[0], u[1]);
    return l >= 0.5 && l <= court && Math.min(Math.abs(u[0]), Math.abs(u[1])) <= 0.25 * l;
  };
  for (const ligne of aplatir(cmds, 0.05)) {
    const p = ligne.slice();
    if (p.length > 2 && p[0][0] === p[p.length - 1][0] && p[0][1] === p[p.length - 1][1]) p.pop();
    const m = p.length;
    if (m < 4) continue;
    n += m;
    const seg = p.map((a, i) => [p[(i + 1) % m][0] - a[0], p[(i + 1) % m][1] - a[1]] as Pt);
    const tour = seg.map((u, i) => Math.sign(u[0] * seg[(i + 1) % m][1] - u[1] * seg[(i + 1) % m][0]));
    for (let i = 0; i < m; i++) {
      const u = seg[i], v = seg[(i + 1) % m];
      if (!presqueAxe(u) || !presqueAxe(v)) continue;
      const lu = Math.hypot(u[0], u[1]), lv = Math.hypot(v[0], v[1]);
      if (Math.abs(u[0] * v[0] + u[1] * v[1]) > 0.3 * lu * lv) continue;
      if (!tour[i] || (tour[(i + 1) % m] !== -tour[i] && tour[(i - 1 + m) % m] !== -tour[i])) continue;
      esc++;
      longueurs.push(lu, lv);
    }
  }
  longueurs.sort((x, y) => x - y);
  return { part: n ? esc / n : 0, pixel: longueurs.length ? Math.max(1, longueurs[Math.floor(longueurs.length / 4)]) : 1 };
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
  /** Lisser tous les tracés, avec ou sans marches : petites bosses, tremblés, points en trop. */
  tous?: boolean;
  /** Écart-type du lissage, en pixels source. */
  force?: number;
  /** Écart toléré à la simplification, en pixels source. */
  tolerance?: number;
  /** Rendre des courbes lisses entre les sommets gardés (sinon des segments droits). */
  courbes?: boolean;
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
  // pixel source : la marche d’escalier si on en voit, sinon l’unité du relevé (coordonnées en pixels de la numérisation)
  const pixel = esc.part >= 0.01 ? esc.pixel : 1;
  // une décimale pour les petits relevés (le demi-pixel s’y verrait), l’entier ailleurs
  const q = taille < 250 ? 10 : 1;
  const contours: Pt[][] = [];
  for (const ligne of aplatir(cmds, 0.2)) {
    const pts = ligne.slice();
    const [a, b] = [pts[0], pts[pts.length - 1]];
    if (a[0] === b[0] && a[1] === b[1]) pts.pop();
    if (pts.length < 3) continue;
    if (opt.poussiere) {
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      if (Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) < opt.poussiere * pixel) continue;
    }
    // un petit contour (trou de hachure, point) garde sa forme : lissage et simplification à sa mesure
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const cote = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    const echelle = Math.min(1, cote / (8 * pixel));
    const l = lisserPolygone(pts, pixel, (opt.force ?? 1.1) * Math.max(0.4, echelle), (opt.tolerance ?? 0.3) * Math.max(0.15, echelle));
    if (l.length >= 3) contours.push(l);
    else contours.push(simplifier(pts, 0.3 * pixel));
  }
  if (!contours.length) return { d, lisse: false };
  return { d: ecrireRelatif(contours, q, opt.courbes), lisse: true };
}

/**
 * Contours fermés en écriture relative, sur une grille de 1/q : courte, et sans dérive d’arrondi.
 * Avec `courbes`, chaque contour devient une suite de courbes de Bézier qui passent par ses sommets
 * (tangentes de Catmull-Rom), sauf aux vrais coins (plus de 55°), qui restent vifs.
 */
export function ecrireRelatif(contours: [number, number][][], q = 1, courbes = false): string {
  const nb = (v: number) => {
    const t = String(v / q);
    return t.startsWith("0.") ? t.slice(1) : t.startsWith("-0.") ? "-" + t.slice(2) : t;
  };
  const g = (v: number) => Math.round(v * q);
  let sortie = "", cx = 0, cy = 0;
  for (const c of contours) {
    const u = c.filter((p, i) => i === 0 || g(p[0]) !== g(c[i - 1][0]) || g(p[1]) !== g(c[i - 1][1]));
    if (u.length < 3) continue;
    const n = u.length;
    const P = (i: number) => u[(i + n) % n];
    const coin = u.map((_, i) => {
      const a = P(i - 1), b = P(i), d = P(i + 1);
      const v1 = [b[0] - a[0], b[1] - a[1]], v2 = [d[0] - b[0], d[1] - b[1]];
      const cos = (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(v1[0], v1[1]) * Math.hypot(v2[0], v2[1]) || 1);
      return cos < 0.57;
    });
    let s = "", derniere = "";
    const nombres = (vals: number[]) => {
      let t = "";
      for (const v of vals) {
        const x = nb(v);
        t += (t ? (x.startsWith("-") ? "" : " ") : "") + x;
      }
      return t;
    };
    const cmd = (lettre: string, vals: number[]) => {
      const corps = nombres(vals);
      if (lettre === derniere) s += (corps.startsWith("-") ? "" : " ") + corps;
      else s += lettre + corps;
      derniere = lettre;
    };
    const X = u.map((p) => [g(p[0]), g(p[1])]);
    cmd("m", [X[0][0] - cx, X[0][1] - cy]);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const [x0, y0] = X[i], [x1, y1] = X[j];
      if (!courbes || (coin[i] && coin[j])) {
        if (j !== 0) cmd("l", [x1 - x0, y1 - y0]);
        continue;
      }
      const a = P(i - 1), b = P(i), d = P(i + 1), e = P(i + 2);
      const L = Math.hypot(d[0] - b[0], d[1] - b[1]);
      const tangente = (av: number[], ap: number[]) => {
        const t = [ap[0] - av[0], ap[1] - av[1]], m = Math.hypot(t[0], t[1]) || 1;
        return [(t[0] / m) * (L / 3), (t[1] / m) * (L / 3)];
      };
      const t1 = coin[i] ? [0, 0] : tangente(a, d);
      const t2 = coin[j] ? [0, 0] : tangente(b, e);
      const c1 = [g(b[0] + t1[0]), g(b[1] + t1[1])], c2 = [g(d[0] - t2[0]), g(d[1] - t2[1])];
      cmd("c", [c1[0] - x0, c1[1] - y0, c2[0] - x0, c2[1] - y0, x1 - x0, y1 - y0]);
    }
    s += "z";
    sortie += s;
    cx = X[0][0];
    cy = X[0][1];
  }
  return sortie;
}

/** Réglage retenu pour tout le corpus (spec 033). */
export const LISSAGE_CORPUS: OptionsLissage = { tous: true, force: 1.3, tolerance: 0.8, poussiere: 1.5, courbes: true };
