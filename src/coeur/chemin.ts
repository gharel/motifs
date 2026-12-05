// Chemins SVG : lecture (toutes les commandes, arcs compris), mise en absolu, transformation affine,
// aplatissement en polylignes (pour les déformations), écriture SVG et PDF.

export type Commande =
  | { t: "M"; x: number; y: number }
  | { t: "L"; x: number; y: number }
  | { t: "C"; x1: number; y1: number; x2: number; y2: number; x: number; y: number }
  | { t: "Z" };

/** Matrice affine [a, b, c, d, e, f] : x' = a·x + c·y + e, y' = b·x + d·y + f (comme SVG). */
export type Matrice = [number, number, number, number, number, number];

export const IDENTITE: Matrice = [1, 0, 0, 1, 0, 0];

export function multiplier(m: Matrice, n: Matrice): Matrice {
  // m ∘ n : appliquer n, puis m.
  return [
    m[0] * n[0] + m[2] * n[1],
    m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4],
    m[1] * n[4] + m[3] * n[5] + m[5],
  ];
}

export function appliquer(m: Matrice, x: number, y: number): [number, number] {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

const JETON = /([MmLlHhVvCcSsQqTtAaZz])|(-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)/g;
const ARGUMENTS: Record<string, number> = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };

/**
 * Réécrit un chemin absolu M, L, Q, Z à coordonnées entières en commandes relatives : même tracé au point près,
 * un tiers de caractères en moins (spec 022, appliqué au corpus à la construction). Tout autre chemin est rendu tel quel.
 */
export function versRelatif(d: string): string {
  const jetons: (string | number)[] = [...d.matchAll(JETON)].map((j) => j[1] ?? Number(j[2]));
  if (jetons[0] !== "M" || jetons.some((j) => (typeof j === "number" ? !Number.isInteger(j) : !"MLQZ".includes(j)))) return d;
  let sortie = "";
  let derniere = "";
  let commande = "";
  let x = 0, y = 0, debutX = 0, debutY = 0, i = 0;
  const ecrire = (cmd: string, valeurs: number[]) => {
    const nombres = valeurs.map((v, k) => (k > 0 && v >= 0 ? " " : "") + v).join("");
    // Même commande que la précédente : on l’omet (répétition implicite), sauf m qui deviendrait l.
    sortie += cmd === derniere && cmd !== "m" ? (valeurs[0] >= 0 ? " " : "") + nombres : cmd + nombres;
    derniere = cmd;
  };
  while (i < jetons.length) {
    const j = jetons[i];
    if (typeof j === "string") {
      commande = j;
      i++;
      if (j === "Z") {
        sortie += "z";
        derniere = "z";
        x = debutX;
        y = debutY;
      }
      continue;
    }
    const n = commande === "Q" ? 4 : 2;
    const v = jetons.slice(i, i + n);
    if (!commande || commande === "Z" || v.length < n || v.some((e) => typeof e !== "number")) return d;
    const [a, b, c, e] = v as number[];
    if (commande === "M") {
      ecrire("m", [a - x, b - y]);
      [x, y, debutX, debutY] = [a, b, a, b];
      commande = "L"; // des paires après M sont des L
    } else if (commande === "L") {
      ecrire("l", [a - x, b - y]);
      [x, y] = [a, b];
    } else {
      ecrire("q", [a - x, b - y, c - x, e - y]);
      [x, y] = [c, e];
    }
    i += n;
  }
  return sortie;
}

/** Lit un attribut d SVG et rend des commandes absolues M, L, C, Z. */
export function analyser(d: string): Commande[] {
  const jetons: (string | number)[] = [];
  for (const j of d.matchAll(JETON)) jetons.push(j[1] ?? Number(j[2]));
  const sortie: Commande[] = [];
  let i = 0;
  let cx: number = 0, cy: number = 0, debutX: number = 0, debutY: number = 0;
  let dernierCtrl: [number, number] | null = null; // pour S
  let dernierQ: [number, number] | null = null; // pour T
  let commande = "";
  const nombre = () => {
    const v = jetons[i++];
    if (typeof v !== "number") throw new Error(`Chemin SVG invalide près de « ${String(v)} »`);
    return v;
  };
  const cubique = (x1: number, y1: number, x2: number, y2: number, x: number, y: number) => {
    sortie.push({ t: "C", x1, y1, x2, y2, x, y });
    cx = x;
    cy = y;
  };
  while (i < jetons.length) {
    const j = jetons[i];
    if (typeof j === "string") {
      commande = j;
      i++;
      if (commande === "Z" || commande === "z") {
        sortie.push({ t: "Z" });
        cx = debutX;
        cy = debutY;
        dernierCtrl = dernierQ = null;
        continue;
      }
    } else if (!commande) throw new Error("Chemin SVG invalide : nombre sans commande");
    const bas = commande.toLowerCase();
    const rel = commande === bas;
    if (ARGUMENTS[bas] === undefined) throw new Error(`Commande inconnue : ${commande}`);
    const ox = rel ? cx : 0, oy = rel ? cy : 0;
    let ctrl: [number, number] | null = null;
    let q: [number, number] | null = null;
    switch (bas) {
      case "m": {
        const x = nombre() + ox, y = nombre() + oy;
        sortie.push({ t: "M", x, y });
        cx = debutX = x;
        cy = debutY = y;
        commande = rel ? "l" : "L"; // les paires suivantes sont des lignes
        break;
      }
      case "l": {
        const x = nombre() + ox, y = nombre() + oy;
        sortie.push({ t: "L", x, y });
        cx = x;
        cy = y;
        break;
      }
      case "h": {
        const x = nombre() + ox;
        sortie.push({ t: "L", x, y: cy });
        cx = x;
        break;
      }
      case "v": {
        const y = nombre() + oy;
        sortie.push({ t: "L", x: cx, y });
        cy = y;
        break;
      }
      case "c": {
        const x1 = nombre() + ox, y1 = nombre() + oy, x2 = nombre() + ox, y2 = nombre() + oy, x = nombre() + ox, y = nombre() + oy;
        cubique(x1, y1, x2, y2, x, y);
        ctrl = [x2, y2];
        break;
      }
      case "s": {
        const x1: number = dernierCtrl ? 2 * cx - dernierCtrl[0] : cx;
        const y1: number = dernierCtrl ? 2 * cy - dernierCtrl[1] : cy;
        const x2 = nombre() + ox, y2 = nombre() + oy, x = nombre() + ox, y = nombre() + oy;
        cubique(x1, y1, x2, y2, x, y);
        ctrl = [x2, y2];
        break;
      }
      case "q": {
        const qx = nombre() + ox, qy = nombre() + oy, x = nombre() + ox, y = nombre() + oy;
        cubique(cx + (2 / 3) * (qx - cx), cy + (2 / 3) * (qy - cy), x + (2 / 3) * (qx - x), y + (2 / 3) * (qy - y), x, y);
        q = [qx, qy];
        break;
      }
      case "t": {
        const qx: number = dernierQ ? 2 * cx - dernierQ[0] : cx;
        const qy: number = dernierQ ? 2 * cy - dernierQ[1] : cy;
        const x = nombre() + ox, y = nombre() + oy;
        cubique(cx + (2 / 3) * (qx - cx), cy + (2 / 3) * (qy - cy), x + (2 / 3) * (qx - x), y + (2 / 3) * (qy - y), x, y);
        q = [qx, qy];
        break;
      }
      case "a": {
        const rx = nombre(), ry = nombre(), rot = nombre(), grand = nombre(), sens = nombre();
        const x = nombre() + ox, y = nombre() + oy;
        for (const c of arcEnCubiques(cx, cy, rx, ry, rot, grand !== 0, sens !== 0, x, y)) cubique(...c);
        cx = x;
        cy = y;
        break;
      }
    }
    dernierCtrl = ctrl;
    dernierQ = q;
  }
  return sortie;
}

/** Arc elliptique SVG converti en cubiques (paramétrisation par le centre, spec SVG F.6). */
function arcEnCubiques(x1: number, y1: number, rx: number, ry: number, rotDeg: number, grand: boolean, sens: boolean, x2: number, y2: number): [number, number, number, number, number, number][] {
  if ((x1 === x2 && y1 === y2) || rx === 0 || ry === 0) return [[x1, y1, x2, y2, x2, y2]];
  rx = Math.abs(rx);
  ry = Math.abs(ry);
  const phi = (rotDeg * Math.PI) / 180, cos = Math.cos(phi), sin = Math.sin(phi);
  const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2;
  const xp = cos * dx + sin * dy, yp = -sin * dx + cos * dy;
  const lambda = (xp * xp) / (rx * rx) + (yp * yp) / (ry * ry);
  if (lambda > 1) {
    rx *= Math.sqrt(lambda);
    ry *= Math.sqrt(lambda);
  }
  const num = rx * rx * ry * ry - rx * rx * yp * yp - ry * ry * xp * xp;
  const den = rx * rx * yp * yp + ry * ry * xp * xp;
  const coef = (grand === sens ? -1 : 1) * Math.sqrt(Math.max(0, num / den));
  const cxp = (coef * rx * yp) / ry, cyp = (-coef * ry * xp) / rx;
  const centreX = cos * cxp - sin * cyp + (x1 + x2) / 2, centreY = sin * cxp + cos * cyp + (y1 + y2) / 2;
  const angle = (ux: number, uy: number, vx: number, vy: number) => {
    const a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
    return a;
  };
  const t1 = angle(1, 0, (xp - cxp) / rx, (yp - cyp) / ry);
  let dt = angle((xp - cxp) / rx, (yp - cyp) / ry, (-xp - cxp) / rx, (-yp - cyp) / ry);
  if (!sens && dt > 0) dt -= 2 * Math.PI;
  if (sens && dt < 0) dt += 2 * Math.PI;
  const n = Math.max(1, Math.ceil(Math.abs(dt) / (Math.PI / 2)));
  const pas = dt / n, k = (4 / 3) * Math.tan(pas / 4);
  const point = (t: number): [number, number] => [centreX + rx * Math.cos(t) * cos - ry * Math.sin(t) * sin, centreY + rx * Math.cos(t) * sin + ry * Math.sin(t) * cos];
  const derivee = (t: number): [number, number] => [-rx * Math.sin(t) * cos - ry * Math.cos(t) * sin, -rx * Math.sin(t) * sin + ry * Math.cos(t) * cos];
  const morceaux: [number, number, number, number, number, number][] = [];
  for (let s = 0; s < n; s++) {
    const a = t1 + s * pas, b = a + pas;
    const [ax, ay] = point(a), [bx, by] = point(b), [dax, day] = derivee(a), [dbx, dby] = derivee(b);
    morceaux.push([ax + k * dax, ay + k * day, bx - k * dbx, by - k * dby, bx, by]);
  }
  // Le dernier point tombe exactement sur l’extrémité demandée.
  const dernier = morceaux[morceaux.length - 1];
  dernier[4] = x2;
  dernier[5] = y2;
  return morceaux;
}

export function transformer(cmds: Commande[], m: Matrice): Commande[] {
  return cmds.map((c) => {
    if (c.t === "Z") return c;
    if (c.t === "C") {
      const [x1, y1] = appliquer(m, c.x1, c.y1), [x2, y2] = appliquer(m, c.x2, c.y2), [x, y] = appliquer(m, c.x, c.y);
      return { t: "C", x1, y1, x2, y2, x, y };
    }
    const [x, y] = appliquer(m, c.x, c.y);
    return { t: c.t, x, y };
  });
}

const n2 = (v: number) => {
  const r = Math.round(v * 100) / 100;
  return Object.is(r, -0) ? "0" : String(r);
};

export function versSvg(cmds: Commande[]): string {
  return cmds
    .map((c) => (c.t === "Z" ? "Z" : c.t === "C" ? `C${n2(c.x1)} ${n2(c.y1)} ${n2(c.x2)} ${n2(c.y2)} ${n2(c.x)} ${n2(c.y)}` : `${c.t}${n2(c.x)} ${n2(c.y)}`))
    .join("");
}

/** Opérateurs PDF de construction du chemin (m, l, c, h), coordonnées déjà dans l’espace voulu. */
export function versPdf(cmds: Commande[]): string {
  return cmds
    .map((c) => (c.t === "Z" ? "h" : c.t === "C" ? `${n2(c.x1)} ${n2(c.y1)} ${n2(c.x2)} ${n2(c.y2)} ${n2(c.x)} ${n2(c.y)} c` : `${n2(c.x)} ${n2(c.y)} ${c.t === "M" ? "m" : "l"}`))
    .join("\n");
}

export type Polyligne = [number, number][];

/** Aplatissement en polylignes fermées ou ouvertes ; tolérance en unités du chemin. */
export function aplatir(cmds: Commande[], tolerance = 0.25): Polyligne[] {
  const lignes: Polyligne[] = [];
  let courante: Polyligne = [];
  let x = 0, y = 0;
  for (const c of cmds) {
    if (c.t === "M") {
      if (courante.length > 1) lignes.push(courante);
      courante = [[c.x, c.y]];
      x = c.x;
      y = c.y;
    } else if (c.t === "L") {
      courante.push([c.x, c.y]);
      x = c.x;
      y = c.y;
    } else if (c.t === "C") {
      const longueur = Math.hypot(c.x1 - x, c.y1 - y) + Math.hypot(c.x2 - c.x1, c.y2 - c.y1) + Math.hypot(c.x - c.x2, c.y - c.y2);
      const n = Math.min(64, Math.max(2, Math.ceil(Math.sqrt(longueur / tolerance))));
      for (let k = 1; k <= n; k++) {
        const t = k / n, u = 1 - t;
        courante.push([
          u * u * u * x + 3 * u * u * t * c.x1 + 3 * u * t * t * c.x2 + t * t * t * c.x,
          u * u * u * y + 3 * u * u * t * c.y1 + 3 * u * t * t * c.y2 + t * t * t * c.y,
        ]);
      }
      x = c.x;
      y = c.y;
    } else if (courante.length) {
      const [px, py] = courante[0];
      const [dx, dy] = courante[courante.length - 1];
      if (dx !== px || dy !== py) courante.push([px, py]); // le côté de fermeture compte aussi
      if (courante.length > 1) lignes.push(courante);
      courante = [[px, py]];
      x = px;
      y = py;
    }
  }
  if (courante.length > 1) lignes.push(courante);
  return lignes;
}

/** Découpe les segments trop longs, pour qu’une déformation non linéaire courbe bien les droites. */
export function densifier(p: Polyligne, pasMax: number): Polyligne {
  const sortie: Polyligne = [p[0]];
  for (let i = 1; i < p.length; i++) {
    const [ax, ay] = p[i - 1], [bx, by] = p[i];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / pasMax));
    for (let k = 1; k <= n; k++) sortie.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
  }
  return sortie;
}

/** Applique une fonction de déformation à un chemin : rend des polygones fermés. */
export function deformer(cmds: Commande[], f: (x: number, y: number) => [number, number], pasMax: number, tolerance = 0.25): Commande[] {
  const sortie: Commande[] = [];
  for (const ligne of aplatir(cmds, tolerance)) {
    const points = densifier(ligne, pasMax).map(([x, y]) => f(x, y));
    points.forEach(([x, y], i) => sortie.push({ t: i ? "L" : "M", x, y }));
    sortie.push({ t: "Z" });
  }
  return sortie;
}

export interface Boite {
  x: number;
  y: number;
  l: number;
  h: number;
}

export function boite(cmds: Commande[]): Boite {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const ligne of aplatir(cmds, 0.5))
    for (const [x, y] of ligne) {
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  if (!Number.isFinite(minX)) return { x: 0, y: 0, l: 0, h: 0 };
  return { x: minX, y: minY, l: maxX - minX, h: maxY - minY };
}

export function lireViewBox(vb: string): Boite {
  const [x, y, l, h] = vb.trim().split(/[\s,]+/).map(Number);
  return { x, y, l, h };
}
