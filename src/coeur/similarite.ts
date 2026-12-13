// Similarité de formes (spec 029) : empreinte binaire 64 × 64 cadrée sur l’encre, décrite par les orientations
// de ses bords (histogrammes par case de 8 × 8) et par l’image floutée, comparée au cosinus sous les huit
// symétries du carré. Sans dépendance, pour servir à l’appli comme aux outils Node. Mesuré sur le corpus :
// meilleur que le Dice tolérant sur la silhouette (52 % contre 28 % de rappel à 3).

export type Polyligne = [number, number][];

export interface Empreinte {
  n: number;
  /** Encre (1) ou fond (0), ligne par ligne. */
  bits: Uint8Array;
  /** Nombre de cases encrées. */
  encre: number;
  /** Largeur sur hauteur de l’encre (1 si vide). */
  rapport: number;
}

export const TAILLE = 64;
const SURECH = 3;

function compter(b: Uint8Array): number {
  let s = 0;
  for (const v of b) s += v;
  return s;
}

/** Réduit une grille (N·k)² en N² : une case est encrée si l’un de ses points l’est (les traits fins restent). */
function reduire(grand: Uint8Array, n: number, k: number): Empreinte {
  const g = n * k;
  const bits = new Uint8Array(n * n);
  for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) if (grand[y * g + x]) bits[((y / k) | 0) * n + ((x / k) | 0)] = 1;
  return { n, bits, encre: compter(bits), rapport: 1 };
}

/** Échelle et décalage qui posent la boîte [x0, y0, l, h] au centre d’un carré de côté `g`, avec une marge d’une case. */
function cadrage(x0: number, y0: number, l: number, h: number, g: number, marge: number) {
  const s = (g - 2 * marge) / Math.max(l, h, 1e-9);
  return { s, dx: (g - l * s) / 2 - x0 * s, dy: (g - h * s) / 2 - y0 * s };
}

/** Empreinte d’un tracé vectoriel déjà aplati en polylignes. */
export function empreinteTrace(lignes: readonly Polyligne[], regle: "evenodd" | "nonzero", n = TAILLE): Empreinte {
  const pts = lignes.flat();
  if (!pts.length) return { n, bits: new Uint8Array(n * n), encre: 0, rapport: 1 };
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  const g = n * SURECH;
  const { s, dx, dy } = cadrage(x0, y0, x1 - x0, y1 - y0, g, SURECH);
  const aretes: [number, number, number, number][] = [];
  for (const l of lignes) {
    for (let i = 0; i < l.length; i++) {
      const a = l[i], b = l[(i + 1) % l.length]; // chaque polyligne est fermée pour le remplissage
      aretes.push([a[0] * s + dx, a[1] * s + dy, b[0] * s + dx, b[1] * s + dy]);
    }
  }
  const grand = new Uint8Array(g * g);
  const croise: [number, number][] = [];
  for (let j = 0; j < g; j++) {
    const yc = j + 0.5;
    croise.length = 0;
    for (const [ax, ay, bx, by] of aretes) {
      if (ay <= yc === by <= yc) continue;
      croise.push([ax + ((yc - ay) / (by - ay)) * (bx - ax), by > ay ? 1 : -1]);
    }
    croise.sort((p, q) => p[0] - q[0]);
    let enroulement = 0, k = 0;
    for (let i = 0; i < g; i++) {
      const xc = i + 0.5;
      while (k < croise.length && croise[k][0] <= xc) {
        enroulement += regle === "evenodd" ? 1 : croise[k][1];
        k++;
      }
      if (regle === "evenodd" ? enroulement % 2 : enroulement) grand[j * g + i] = 1;
    }
  }
  // Les contours eux-mêmes comptent aussi : un trait très fin ne disparaît pas entre deux points d’échantillonnage.
  for (const [ax, ay, bx, by] of aretes) {
    const pas = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay)));
    for (let t = 0; t <= pas; t++) {
      const x = Math.min(g - 1, Math.max(0, Math.floor(ax + ((bx - ax) * t) / pas)));
      const y = Math.min(g - 1, Math.max(0, Math.floor(ay + ((by - ay) * t) / pas)));
      grand[y * g + x] = 1;
    }
  }
  return { ...reduire(grand, n, SURECH), rapport: (x1 - x0 || 1) / (y1 - y0 || 1) };
}

/** Empreinte d’un masque binaire (1 = encre), par exemple une photo détourée. */
export function empreinteBitmap(masque: Uint8Array, l: number, h: number, n = TAILLE): Empreinte {
  let x0 = l, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) if (masque[y * l + x]) {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  if (x1 < 0) return { n, bits: new Uint8Array(n * n), encre: 0, rapport: 1 };
  const g = n * SURECH;
  const { s, dx, dy } = cadrage(x0, y0, x1 + 1 - x0, y1 + 1 - y0, g, SURECH);
  const grand = new Uint8Array(g * g);
  for (let j = 0; j < g; j++) for (let i = 0; i < g; i++) {
    const x = Math.floor((i + 0.5 - dx) / s), y = Math.floor((j + 0.5 - dy) / s);
    if (x >= 0 && y >= 0 && x < l && y < h && masque[y * l + x]) grand[j * g + i] = 1;
  }
  return reduire(grand, n, SURECH);
}

/** Flou gaussien de rayon `r`, centré et normé (moyenne nulle, norme 1). */
function flou(b: ArrayLike<number>, n: number, r: number): Float32Array {
  const o = new Float32Array(n * n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let s = 0, c = 0;
      for (let v = -r; v <= r; v++)
        for (let u = -r; u <= r; u++) {
          const w = Math.exp(-(u * u + v * v) / (r * r));
          const X = x + u, Y = y + v;
          if (X >= 0 && Y >= 0 && X < n && Y < n) s += w * b[Y * n + X];
          c += w;
        }
      o[y * n + x] = s / c;
    }
  return normer(o, true);
}

function normer(o: Float32Array, centrer = false): Float32Array {
  if (centrer) {
    let m = 0;
    for (const v of o) m += v;
    m /= o.length;
    for (let i = 0; i < o.length; i++) o[i] -= m;
  }
  let q = 0;
  for (const v of o) q += v * v;
  q = Math.sqrt(q) || 1;
  for (let i = 0; i < o.length; i++) o[i] /= q;
  return o;
}

/** Histogrammes des orientations des bords (9 classes) par case de 8 × 8, sur l’image légèrement floutée. */
function orientations(b: Uint8Array, n: number): Float32Array {
  const f = flou(b, n, 2);
  const cases = n / 8, classes = 9;
  const h = new Float32Array(cases * cases * classes);
  for (let y = 1; y < n - 1; y++)
    for (let x = 1; x < n - 1; x++) {
      const gx = f[y * n + x + 1] - f[y * n + x - 1], gy = f[(y + 1) * n + x] - f[(y - 1) * n + x];
      const m = Math.hypot(gx, gy);
      if (!m) continue;
      let a = Math.atan2(gy, gx);
      if (a < 0) a += Math.PI;
      h[(((y / 8) | 0) * cases + ((x / 8) | 0)) * classes + Math.min(classes - 1, Math.floor((a / Math.PI) * classes))] += m;
    }
  return normer(h);
}

/** Descripteur d’une grille : orientations et image floutée, à poids égaux, de norme 1. */
function decrire(b: Uint8Array, n: number): Float32Array {
  const h = orientations(b, n), f = flou(b, n, 4);
  const o = new Float32Array(h.length + f.length);
  for (let i = 0; i < h.length; i++) o[i] = h[i] * Math.SQRT1_2;
  for (let i = 0; i < f.length; i++) o[h.length + i] = f[i] * Math.SQRT1_2;
  return o;
}

/** Les huit symétries du carré (identité, quarts de tour, miroirs). */
function symetries(b: Uint8Array, n: number): Uint8Array[] {
  const f: ((x: number, y: number) => number)[] = [
    (x, y) => y * n + x,
    (x, y) => x * n + (n - 1 - y),
    (x, y) => (n - 1 - y) * n + (n - 1 - x),
    (x, y) => (n - 1 - x) * n + y,
    (x, y) => y * n + (n - 1 - x),
    (x, y) => (n - 1 - y) * n + x,
    (x, y) => x * n + y,
    (x, y) => (n - 1 - x) * n + (n - 1 - y),
  ];
  return f.map((idx) => {
    const r = new Uint8Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) r[idx(x, y)] = b[y * n + x];
    return r;
  });
}

const cacheDescripteur = new WeakMap<Empreinte, Float32Array>();
const cacheSymetries = new WeakMap<Empreinte, Float32Array[]>();
function descripteur(e: Empreinte): Float32Array {
  let d = cacheDescripteur.get(e);
  if (!d) cacheDescripteur.set(e, (d = decrire(e.bits, e.n)));
  return d;
}
function descripteursSymetriques(e: Empreinte): Float32Array[] {
  let d = cacheSymetries.get(e);
  if (!d) cacheSymetries.set(e, (d = symetries(e.bits, e.n).map((s) => decrire(s, e.n))));
  return d;
}

export interface Options {
  /** Quarts de tour permis (photo prise de travers) ; sinon seulement l’original et ses miroirs (dessin droit). */
  rotations?: boolean;
}

/** Les symétries qui gardent l’orientation (identité, miroirs horizontal, vertical, demi-tour). */
const DROITES = [0, 2, 4, 5];

/**
 * Score de 0 à 1 : cosinus des descripteurs (ramené à 0 s’il est négatif), le meilleur des symétries permises
 * de `a`, multiplié par la racine du rapport des proportions (un objet élancé ne ressemble pas à une frise).
 */
export function similarite(a: Empreinte, b: Empreinte, options: Options = {}): number {
  if (!a.encre || !b.encre || a.n !== b.n) return 0;
  const rotations = options.rotations ?? true;
  const db = descripteur(b);
  let meilleur = 0;
  descripteursSymetriques(a).forEach((s, k) => {
    if (!rotations && !DROITES.includes(k)) return;
    const quart = k === 1 || k === 3 || k === 6 || k === 7;
    const ra = quart ? 1 / a.rapport : a.rapport;
    const proportions = (Math.min(ra, b.rapport) / Math.max(ra, b.rapport)) ** 0.25;
    let p = 0;
    for (let i = 0; i < s.length; i++) p += s[i] * db[i];
    meilleur = Math.max(meilleur, Math.max(0, p) * proportions);
  });
  return Math.min(1, meilleur);
}

export interface Candidat {
  id: string;
  empreinte: Empreinte;
}

/**
 * Les `k` candidats les plus proches de `cible`, du plus au moins proche. Avec `entree`, un seul candidat par
 * entrée (le plus proche de ses variantes) : les suggestions couvrent `k` entrées différentes.
 */
export function plusProches(cible: Empreinte, candidats: readonly Candidat[], k = 3, entree?: (id: string) => string, options: Options = {}): { id: string; score: number }[] {
  const tries = candidats.map((c) => ({ id: c.id, score: similarite(cible, c.empreinte, options) })).sort((p, q) => q.score - p.score);
  if (!entree) return tries.slice(0, k);
  const vues = new Set<string>();
  const sortie: { id: string; score: number }[] = [];
  for (const t of tries) {
    const e = entree(t.id);
    if (vues.has(e)) continue;
    vues.add(e);
    sortie.push(t);
    if (sortie.length === k) break;
  }
  return sortie;
}
