// Traitement d’image pour Mes motifs (spec 009, ADR 0004) : niveaux de gris, seuil, taches,
// gomme ; et homographie (redresser une photo, poser une frise en perspective : 012).

/** Luminance 0-255 d’une image RGBA (canal alpha : transparent = blanc). */
export function niveauxDeGris(rgba: Uint8ClampedArray): Uint8Array {
  const n = rgba.length / 4, g = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const a = rgba[i * 4 + 3] / 255;
    const l = 0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
    g[i] = Math.round(l * a + 255 * (1 - a));
  }
  return g;
}

/** 1 = encre (plus sombre que le seuil), 0 = fond. */
export function binariser(gris: Uint8Array, seuil: number): Uint8Array {
  const m = new Uint8Array(gris.length);
  for (let i = 0; i < gris.length; i++) m[i] = gris[i] < seuil ? 1 : 0;
  return m;
}

/** Seuil d’Otsu : point de départ raisonnable pour une photo. */
export function seuilOtsu(gris: Uint8Array): number {
  const hist = new Array<number>(256).fill(0);
  for (const v of gris) hist[v]++;
  const total = gris.length;
  let somme = 0;
  for (let i = 0; i < 256; i++) somme += i * hist[i];
  let sommeB = 0, poidsB = 0, meilleur = 0, seuil = 128;
  for (let t = 0; t < 256; t++) {
    poidsB += hist[t];
    if (!poidsB) continue;
    const poidsF = total - poidsB;
    if (!poidsF) break;
    sommeB += t * hist[t];
    const mB = sommeB / poidsB, mF = (somme - sommeB) / poidsF;
    const v = poidsB * poidsF * (mB - mF) ** 2;
    if (v > meilleur) {
      meilleur = v;
      seuil = t + 1;
    }
  }
  return seuil;
}

/**
 * Retire les composantes connexes (8-voisinage) de moins de `tailleMin` pixels, pour l’encre
 * comme pour les trous du fond (petits points blancs dans un aplat), comme la chaîne de relevé.
 */
export function retirerTaches(masque: Uint8Array, largeur: number, hauteur: number, tailleMin: number): Uint8Array {
  if (tailleMin <= 0) return masque.slice();
  const sortie = masque.slice();
  for (const valeur of [1, 0]) {
    const vu = new Uint8Array(masque.length);
    const pile = new Int32Array(masque.length);
    for (let depart = 0; depart < masque.length; depart++) {
      if (vu[depart] || sortie[depart] !== valeur) continue;
      let haut = 0, n = 0, bord = false;
      const composante: number[] = [];
      pile[haut++] = depart;
      vu[depart] = 1;
      while (haut) {
        const p = pile[--haut];
        composante.push(p);
        n++;
        const x = p % largeur, y = (p - x) / largeur;
        if (x === 0 || y === 0 || x === largeur - 1 || y === hauteur - 1) bord = true;
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            if (!dx && !dy) continue;
            const nx = x + dx, ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= largeur || ny >= hauteur) continue;
            const q = ny * largeur + nx;
            if (!vu[q] && sortie[q] === valeur) {
              vu[q] = 1;
              pile[haut++] = q;
            }
          }
      }
      // Le fond qui touche le bord n’est jamais un trou à boucher.
      if (n < tailleMin && !(valeur === 0 && bord)) for (const p of composante) sortie[p] = 1 - valeur;
    }
  }
  return sortie;
}

/** Gomme : remet à 0 (fond) un disque de rayon r centré en (cx, cy). */
export function gommer(masque: Uint8Array, largeur: number, hauteur: number, cx: number, cy: number, r: number, valeur = 0): void {
  for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(hauteur - 1, Math.ceil(cy + r)); y++)
    for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(largeur - 1, Math.ceil(cx + r)); x++)
      if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) masque[y * largeur + x] = valeur;
}

/** Remplissage d’une zone fermée (4-voisinage) : rend les indices des pixels de même valeur. */
export function zone(masque: Uint8Array, largeur: number, hauteur: number, x0: number, y0: number): number[] {
  const depart = y0 * largeur + x0, valeur = masque[depart];
  const vu = new Uint8Array(masque.length), pile = [depart], sortie: number[] = [];
  vu[depart] = 1;
  while (pile.length) {
    const p = pile.pop()!;
    sortie.push(p);
    const x = p % largeur, y = (p - x) / largeur;
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (nx < 0 || ny < 0 || nx >= largeur || ny >= hauteur) continue;
      const q = ny * largeur + nx;
      if (!vu[q] && masque[q] === valeur) {
        vu[q] = 1;
        pile.push(q);
      }
    }
  }
  return sortie;
}

/** Image RGBA noir et blanc à partir du masque (pour la vectorisation). */
export function masqueVersRgba(masque: Uint8Array): Uint8ClampedArray {
  const rgba = new Uint8ClampedArray(masque.length * 4);
  for (let i = 0; i < masque.length; i++) {
    const v = masque[i] ? 0 : 255;
    rgba[i * 4] = rgba[i * 4 + 1] = rgba[i * 4 + 2] = v;
    rgba[i * 4 + 3] = 255;
  }
  return rgba;
}

// ---------- Homographie ----------

export type Point = [number, number];
/** Matrice 3 × 3 en ligne (h33 = 1). */
export type Homographie = [number, number, number, number, number, number, number, number, number];

/** Résout A·x = b (élimination de Gauss avec pivot partiel). */
function resoudre(a: number[][], b: number[]): number[] {
  const n = b.length;
  const m = a.map((ligne, i) => [...ligne, b[i]]);
  for (let c = 0; c < n; c++) {
    let pivot = c;
    for (let l = c + 1; l < n; l++) if (Math.abs(m[l][c]) > Math.abs(m[pivot][c])) pivot = l;
    if (Math.abs(m[pivot][c]) < 1e-12) throw new Error("Points alignés : homographie impossible");
    [m[c], m[pivot]] = [m[pivot], m[c]];
    for (let l = 0; l < n; l++) {
      if (l === c) continue;
      const f = m[l][c] / m[c][c];
      for (let k = c; k <= n; k++) m[l][k] -= f * m[c][k];
    }
  }
  return m.map((ligne, i) => ligne[n] / ligne[i]);
}

/** Homographie qui envoie les quatre points `de` sur les quatre points `vers`. */
export function homographie(de: Point[], vers: Point[]): Homographie {
  const a: number[][] = [], b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = de[i], [u, v] = vers[i];
    a.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    a.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }
  const h = resoudre(a, b);
  return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
}

export function appliquerH(h: Homographie, x: number, y: number): Point {
  const w = h[6] * x + h[7] * y + h[8];
  return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w];
}

/** Valeur CSS matrix3d de l’homographie (pour poser un élément en perspective). */
export function matrix3d(h: Homographie): string {
  const m = [h[0], h[3], 0, h[6], h[1], h[4], 0, h[7], 0, 0, 1, 0, h[2], h[5], 0, h[8]];
  return `matrix3d(${m.map((v) => Math.round(v * 1e9) / 1e9).join(",")})`;
}

/**
 * Redresse une image : pour chaque pixel de la sortie (l × h), cherche le pixel source par
 * l’homographie sortie → source (plus proche voisin).
 */
export function redresser(source: Uint8ClampedArray, ls: number, hs: number, coins: Point[], l: number, h: number): Uint8ClampedArray {
  const inv = homographie(
    [
      [0, 0],
      [l, 0],
      [l, h],
      [0, h],
    ],
    coins,
  );
  const sortie = new Uint8ClampedArray(l * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < l; x++) {
      const [sx, sy] = appliquerH(inv, x + 0.5, y + 0.5);
      const px = Math.min(ls - 1, Math.max(0, Math.floor(sx))), py = Math.min(hs - 1, Math.max(0, Math.floor(sy)));
      const i = (y * l + x) * 4, j = (py * ls + px) * 4;
      sortie[i] = source[j];
      sortie[i + 1] = source[j + 1];
      sortie[i + 2] = source[j + 2];
      sortie[i + 3] = source[j + 3];
    }
  return sortie;
}

/** Dimensions ramenées à `max` pixels sur le plus grand côté. */
export function ramener(l: number, h: number, max: number): { l: number; h: number } {
  const k = Math.min(1, max / Math.max(l, h));
  return { l: Math.max(1, Math.round(l * k)), h: Math.max(1, Math.round(h * k)) };
}
