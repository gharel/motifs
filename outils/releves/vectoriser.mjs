// Vectorise les relevés nettoyés (PNG noir sur blanc) avec imagetracerjs (ADR 0004).
// Couche noire seule, trous rattachés à leur forme, un seul chemin en pair-impair, coordonnées entières.
// Usage : node outils/releves/vectoriser.mjs <dossier_png> <dossier_svg> [--echelle k]
// --echelle k : les PNG sont agrandis k fois (lissés avant le seuil) ; les coordonnées sont ramenées
// à la taille d’origine avec une décimale, ce qui évite l’effet d’escalier des petits relevés.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { PNG } = require('pngjs');
const ImageTracer = require('imagetracerjs');

const [, , dossierIn, dossierOut, option, valeur] = process.argv;
const k = option === '--echelle' ? Number(valeur) : 1;
// tolérance d’ajustement en pixels d’origine (MOTIFS_TOLERANCE, 1 par défaut) : plus haute, moins de points
const TOL = k === 1 ? 1 : Number(process.env.MOTIFS_TOLERANCE ?? 1);
if (!dossierIn || !dossierOut) {
  console.error('Usage : node vectoriser.mjs <dossier_png> <dossier_svg>');
  process.exit(1);
}
fs.mkdirSync(dossierOut, { recursive: true });

const REGLAGES = {
  numberofcolors: 2,
  colorsampling: 0,
  pal: [{ r: 0, g: 0, b: 0, a: 255 }, { r: 255, g: 255, b: 255, a: 255 }],
  ltres: Math.max(1, TOL * k),
  qtres: Math.max(1, TOL * k),
  pathomit: 12 * k,
  rightangleenhance: true,
  blurradius: 0,
  linefilter: true,
};

// coordonnées entières à la taille d’origine (le contour lissé reste à moins d’un demi-pixel près),
// une décimale pour les petits relevés, où le demi-pixel se verrait une fois agrandi
let r = (v) => Math.round(v / k);

function sousChemin(p) {
  const s = p.segments;
  let d = `M${r(s[0].x1)} ${r(s[0].y1)}`;
  for (const g of s) d += g.type === 'L' ? `L${r(g.x2)} ${r(g.y2)}` : `Q${r(g.x2)} ${r(g.y2)} ${r(g.x3)} ${r(g.y3)}`;
  return `${d}Z`;
}

for (const f of fs.readdirSync(dossierIn).filter((x) => x.endsWith('.png')).sort()) {
  const png = PNG.sync.read(fs.readFileSync(path.join(dossierIn, f)));
  r = k > 1 && Math.max(png.width, png.height) / k < 600 ? (v) => Math.round((v / k) * 10) / 10 : (v) => Math.round(v / k);
  const td = ImageTracer.imagedataToTracedata({ width: png.width, height: png.height, data: png.data }, REGLAGES);
  const couche = td.layers[0]; // couleur 0 de la palette : le noir
  const chemins = [];
  for (const p of couche) {
    if (p.isholepath) continue;
    let d = sousChemin(p);
    for (const h of p.holechildren) d += sousChemin(couche[h]);
    chemins.push(d);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.round(png.width / k)} ${Math.round(png.height / k)}"><path fill-rule="evenodd" d="${chemins.join('')}"/></svg>\n`;
  fs.writeFileSync(path.join(dossierOut, f.replace(/\.png$/, '.svg')), svg);
}
