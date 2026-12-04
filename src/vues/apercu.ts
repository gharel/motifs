// Aperçu sur la pièce (proposition 012) : poser le motif ou la frise sur la photo de la pièce,
// en perspective (quatre coins) ou enroulé sur un cylindre (axe et diamètre apparents).

import { poser, projectionCylindre, projectionPerspective, type Cylindre, type OptionsPose } from "../coeur/apercu";
import type { Point } from "../coeur/image";
import { ramener } from "../coeur/image";
import { motif } from "../corpus";
import { dessinFrise, dessinMotif, svgDessin, type Dessin } from "../dessin";
import { friseCourante } from "../etat-atelier";
import { annoncer, esc, icone, lireNombre, NBSP } from "../outils";
import { compresser } from "../stockage";
import { enroulementCourant } from "./atelier";
import { ajouterPhotoAuCarnet } from "./carnet";
import type { Vue } from "./vue";

const MAX_PHOTO = 1400;
const PX_PAR_MM = 6;

let section: HTMLElement;
let dessin: Dessin | null = null;
let titre = "";
let retour = "#/atelier";
let photo: { rgba: Uint8ClampedArray; l: number; h: number } | null = null;
let raster: { rgba: Uint8ClampedArray; l: number; h: number } | null = null;
let mode: "perspective" | "cylindre" = "perspective";
let coins: Point[] = [];
let cyl: Cylindre = { axe: 0, haut: 0, rayon: 100, diametre: 100, rotation: 0 };
let pose: OptionsPose = { opacite: 0.85, mode: "multiplier", couleur: [40, 26, 16] };
let image = 0;

/** Rastérise le dessin (encre = opaque, fond transparent) à PX_PAR_MM, plafonné à 4000 px. */
async function rasteriser(d: Dessin) {
  const k = Math.min(PX_PAR_MM, 4000 / Math.max(d.largeur, d.hauteur));
  const l = Math.max(1, Math.round(d.largeur * k)), h = Math.max(1, Math.round(d.hauteur * k));
  const svg = svgDessin({ ...d, traits: [] }).replace(/^<svg /, `<svg width="${l}" height="${h}" preserveAspectRatio="none" `);
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  img.src = url;
  await img.decode();
  URL.revokeObjectURL(url);
  const c = new OffscreenCanvas(l, h);
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0, l, h);
  const px = ctx.getImageData(0, 0, l, h).data;
  // Garder l’encre (sombre) en alpha ; le papier du négatif devient transparent.
  for (let i = 0; i < px.length; i += 4) {
    const sombre = px[i] < 128 ? px[i + 3] : 0;
    px[i] = px[i + 1] = px[i + 2] = 0;
    px[i + 3] = sombre;
  }
  raster = { rgba: px, l, h };
}

function couleurHex(): string {
  return `#${pose.couleur.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

function composer(): Uint8ClampedArray | null {
  if (!photo || !raster || !dessin) return null;
  const p =
    mode === "perspective"
      ? projectionPerspective(coins, raster.l, raster.h)
      : projectionCylindre(cyl, dessin.largeur, dessin.hauteur, raster.l / dessin.largeur);
  return poser(photo.rgba, photo.l, photo.h, raster.rgba, raster.l, raster.h, p, pose);
}

function rendre() {
  cancelAnimationFrame(image);
  image = requestAnimationFrame(() => {
    const c = section.querySelector<HTMLCanvasElement>("#toile-apercu");
    const r = composer();
    if (!c || !r || !photo) return;
    c.getContext("2d")!.putImageData(new ImageData(new Uint8ClampedArray(r), photo.l, photo.h), 0, 0);
    placerPoignees();
  });
}

function poignees(): Point[] {
  if (mode === "perspective") return coins;
  return [
    [cyl.axe, cyl.haut],
    [cyl.axe + cyl.rayon, cyl.haut],
  ];
}

function placerPoignees() {
  if (!photo) return;
  section.querySelectorAll<HTMLElement>("[data-poignee]").forEach((b) => {
    const [x, y] = poignees()[Number(b.dataset.poignee)] ?? [0, 0];
    b.style.left = `${(x / photo!.l) * 100}%`;
    b.style.top = `${(y / photo!.h) * 100}%`;
  });
}

function reinitialiser() {
  if (!photo || !dessin) return;
  const { l, h } = photo;
  const ratio = dessin.hauteur / dessin.largeur;
  const lq = l * 0.5, hq = Math.min(h * 0.6, lq * ratio);
  const x0 = (l - lq) / 2, y0 = (h - hq) / 2;
  coins = [
    [x0, y0],
    [x0 + lq, y0],
    [x0 + lq, y0 + hq],
    [x0, y0 + hq],
  ];
  cyl = { ...cyl, axe: l / 2, haut: h * 0.4, rayon: l * 0.25, diametre: enroulementCourant().diametre || 100 };
}

function libellesPoignees(): string[] {
  return mode === "perspective" ? ["Coin haut gauche", "Coin haut droit", "Coin bas droit", "Coin bas gauche"] : ["Haut de la bande, sur l’axe de la pièce", "Bord droit de la pièce"];
}

function scene(): string {
  if (!photo) {
    return `<div class="vide"><p>Photographiez la pièce bien de face, sous une lumière égale : le motif sera posé dessus.</p>
      <div class="rangee" style="justify-content:center">
        <label class="ui-btn">${icone("photo")}Prendre une photo<input type="file" accept="image/*" capture="environment" class="sr-only" data-photo /></label>
        <label class="ui-btn ui-btn--outline">${icone("image")}Choisir une image<input type="file" accept="image/*" class="sr-only" data-photo /></label>
      </div></div>`;
  }
  return `<div class="scene-apercu" style="aspect-ratio:${photo.l} / ${photo.h};width:min(100%, calc(70vh * ${(photo.l / photo.h).toFixed(3)}))">
      <canvas id="toile-apercu" width="${photo.l}" height="${photo.h}" role="img" aria-label="Photo de la pièce avec ${esc(titre)} posé dessus"></canvas>
      ${libellesPoignees().map((l, i) => `<button class="poignee" type="button" data-poignee="${i}" aria-label="${l} (flèches pour déplacer)"></button>`).join("")}
    </div>`;
}

function reglages(): string {
  return `<div class="ui-card champs">
    <div class="ui-field"><span class="ui-label">Pose</span><div class="ui-tabs" role="radiogroup" aria-label="Pose">
      <button class="ui-tabs__trigger" type="button" role="radio" aria-checked="${mode === "perspective"}" data-mode="perspective">Perspective</button>
      <button class="ui-tabs__trigger" type="button" role="radio" aria-checked="${mode === "cylindre"}" data-mode="cylindre">Sur un cylindre</button>
    </div><span class="ui-note">${mode === "perspective" ? "Placez les quatre coins sur la surface de la pièce." : "Pièce photographiée debout : placez la poignée du haut sur l’axe, celle de droite sur le bord de la pièce."}</span></div>
    ${
      mode === "cylindre"
        ? `<label class="ui-field"><span class="ui-label">Diamètre réel de la pièce</span><span class="unite"><input class="ui-input" id="diametre-apercu" type="number" inputmode="decimal" min="10" max="2000" value="${cyl.diametre}" /><span>mm</span></span></label>
           <label class="ui-field"><span class="ui-label">Rotation <output id="val-rotation">${cyl.rotation}°</output></span><input class="ui-slider" id="rotation-apercu" type="range" min="-180" max="180" value="${cyl.rotation}" /></label>`
        : ""
    }
    <label class="ui-field"><span class="ui-label">Opacité <output id="val-opacite">${Math.round(pose.opacite * 100)}${NBSP}%</output></span><input class="ui-slider" id="opacite-apercu" type="range" min="10" max="100" value="${Math.round(pose.opacite * 100)}" /></label>
    <div class="champ-ligne">
      <label class="ui-field"><span class="ui-label">Fusion</span><select class="ui-select" id="fusion-apercu"><option value="multiplier"${pose.mode === "multiplier" ? " selected" : ""}>Multiplier</option><option value="normal"${pose.mode === "normal" ? " selected" : ""}>Normale</option></select></label>
      <label class="ui-field"><span class="ui-label">Teinte</span><input class="ui-input" id="couleur-apercu" type="color" value="${couleurHex()}" /></label>
    </div>
    <p class="ui-note">« Multiplier » garde le fil et les reflets du bois sous le trait.</p>
    <div class="rangee">
      <button class="ui-btn" type="button" id="enregistrer-apercu"${photo ? "" : " disabled"}>${icone("enregistrer")}Enregistrer dans le carnet</button>
      ${photo ? `<label class="ui-btn ui-btn--outline">${icone("photo")}Autre photo<input type="file" accept="image/*" class="sr-only" data-photo /></label>` : ""}
    </div>
  </div>`;
}

function afficherTout() {
  section.querySelector("#apercu-corps")!.innerHTML = `<div class="gabarit">${reglages()}<div>${scene()}</div></div>`;
  if (photo) rendre();
}

async function lirePhoto(f: File) {
  try {
    const bmp = await createImageBitmap(f);
    const { l, h } = ramener(bmp.width, bmp.height, MAX_PHOTO);
    const c = new OffscreenCanvas(l, h);
    const ctx = c.getContext("2d")!;
    ctx.drawImage(bmp, 0, 0, l, h);
    bmp.close();
    photo = { rgba: ctx.getImageData(0, 0, l, h).data, l, h };
    reinitialiser();
    afficherTout();
  } catch {
    annoncer("Cette image n’a pas pu être lue.");
  }
}

let pret = false;
function preparer() {
  let actif = -1;
  section.addEventListener("pointerdown", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("[data-poignee]");
    if (!b) return;
    actif = Number(b.dataset.poignee);
    b.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  const deplacer = (i: number, x: number, y: number) => {
    if (!photo) return;
    x = Math.min(photo.l, Math.max(0, x));
    y = Math.min(photo.h, Math.max(0, y));
    if (mode === "perspective") coins[i] = [x, y];
    else if (i === 0) cyl = { ...cyl, axe: x, haut: y };
    else cyl = { ...cyl, rayon: Math.max(4, Math.abs(x - cyl.axe)) };
    rendre();
  };
  section.addEventListener("pointermove", (e) => {
    if (actif < 0 || !photo) return;
    const r = section.querySelector<HTMLElement>(".scene-apercu")!.getBoundingClientRect();
    deplacer(actif, ((e.clientX - r.left) / r.width) * photo.l, ((e.clientY - r.top) / r.height) * photo.h);
  });
  section.addEventListener("pointerup", () => (actif = -1));
  section.addEventListener("keydown", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("[data-poignee]");
    if (!b || !photo) return;
    const pas = (e.shiftKey ? 0.05 : 0.01) * Math.max(photo.l, photo.h);
    const d: Record<string, Point> = { ArrowLeft: [-pas, 0], ArrowRight: [pas, 0], ArrowUp: [0, -pas], ArrowDown: [0, pas] };
    if (!d[e.key]) return;
    e.preventDefault();
    const [x, y] = poignees()[Number(b.dataset.poignee)];
    deplacer(Number(b.dataset.poignee), x + d[e.key][0], y + d[e.key][1]);
  });
  section.addEventListener("change", (e) => {
    const c = e.target as HTMLInputElement;
    if (c.dataset.photo !== undefined && c.files?.[0]) void lirePhoto(c.files[0]);
    else if (c.id === "fusion-apercu") {
      pose = { ...pose, mode: c.value as OptionsPose["mode"] };
      rendre();
    } else if (c.id === "diametre-apercu") {
      cyl = { ...cyl, diametre: lireNombre(c, 100, 10, 2000) };
      rendre();
    }
  });
  section.addEventListener("input", (e) => {
    const c = e.target as HTMLInputElement;
    if (c.id === "opacite-apercu") {
      pose = { ...pose, opacite: Number(c.value) / 100 };
      section.querySelector("#val-opacite")!.textContent = `${c.value}${NBSP}%`;
    } else if (c.id === "rotation-apercu") {
      cyl = { ...cyl, rotation: Number(c.value) };
      section.querySelector("#val-rotation")!.textContent = `${c.value}°`;
    } else if (c.id === "couleur-apercu") {
      const v = c.value.match(/[0-9a-f]{2}/gi)!.map((x) => parseInt(x, 16));
      pose = { ...pose, couleur: [v[0], v[1], v[2]] };
    } else return;
    rendre();
  });
  section.addEventListener("click", async (e) => {
    const b = (e.target as Element).closest<HTMLElement>("button");
    if (!b) return;
    if (b.dataset.mode) {
      mode = b.dataset.mode as typeof mode;
      afficherTout();
    } else if (b.id === "enregistrer-apercu") {
      const c = section.querySelector<HTMLCanvasElement>("#toile-apercu");
      if (!c) return;
      const brut = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/png"));
      if (!brut) return;
      await ajouterPhotoAuCarnet(await compresser(brut), `Aperçu : ${titre}`);
    }
  });
  pret = true;
}

export const vueApercu: Vue = {
  async afficher(s, params) {
    section = s;
    if (!pret) preparer();
    if (params[0] === "motif") {
      const m = motif(params[1] ?? "");
      dessin = m ? dessinMotif(m, 100) : null;
      titre = m?.nom ?? "";
      retour = m ? `#/motif/${encodeURIComponent(m.id)}` : "#/catalogue";
      mode = "perspective";
    } else {
      const f = friseCourante();
      dessin = f.sequence.length ? dessinFrise(f) : null;
      titre = f.nom || "la frise";
      retour = "#/atelier";
      mode = "cylindre";
    }
    section.innerHTML = `
      <a class="ui-btn ui-btn--link retour" href="${retour}">${icone("retour")}${params[0] === "motif" ? "Fiche du motif" : "Atelier"}</a>
      <div class="tete-vue"><div><h1 id="t-apercu">Aperçu sur la pièce</h1><p class="ui-note">${dessin ? `${esc(titre)} posé sur une photo de votre pièce, pour juger la taille et l’effet avant de tracer.` : ""}</p></div></div>
      <div id="apercu-corps"></div>`;
    if (!dessin) {
      section.querySelector("#apercu-corps")!.innerHTML = `<div class="vide"><p>Choisissez d’abord un motif dans le catalogue, ou composez une frise dans l’atelier.</p><a class="ui-btn ui-btn--outline ui-btn--sm" href="#/catalogue">Catalogue</a></div>`;
      return;
    }
    await rasteriser(dessin);
    if (photo) reinitialiser();
    afficherTout();
  },
};
