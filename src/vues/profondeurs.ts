// Niveaux de profondeur (proposition 013) : peindre des zones en niveau 1, 2 ou 3 sur un motif ou une frise.

import { zone } from "../coeur/image";
import { coderMasque, decoderMasque, tailleMasque, zonesDeMasque } from "../coeur/profondeurs";
import { motif } from "../corpus";
import { dessinFrise, dessinMotif, svgDessin, type Dessin } from "../dessin";
import { friseCourante } from "../etat-atelier";
import { annoncer, confirmer, esc, icone, lireNombre } from "../outils";
import { ecrire, lire, supprimer, type Profondeurs } from "../stockage";
import type { Vue } from "./vue";

/** Couleurs d’affichage des niveaux (le gabarit, lui, hachure). */
const TEINTES = ["", "rgba(230, 160, 40, 0.45)", "rgba(210, 90, 30, 0.5)", "rgba(150, 30, 20, 0.55)"];
const MM_DEFAUT: [number, number, number] = [2, 5, 10];

/** Le dessin avec ses zones de profondeur enregistrées, ou null s’il n’y en a pas. */
export async function profondeursPour(cle: string, d: Dessin): Promise<Dessin | null> {
  let p: Profondeurs | undefined;
  try {
    p = await lire("profondeurs", cle);
  } catch {
    return null;
  }
  if (!p) return null;
  const m = decoderMasque(p.niveaux, p.largeur * p.hauteur);
  const zones = zonesDeMasque(m, p.largeur, p.hauteur, d.largeur, d.hauteur);
  return zones.length ? { ...d, profondeurs: zones, mmProfondeurs: p.mm } : null;
}

let section: HTMLElement;
let cle = "";
let dessin: Dessin | null = null;
let l = 0, h = 0;
let masque: Uint8Array = new Uint8Array(0);
let encre: Uint8Array = new Uint8Array(0);
let mmNiveaux: [number, number, number] = [...MM_DEFAUT];
let niveau: 0 | 1 | 2 | 3 = 1;
let outil: "pinceau" | "remplir" = "pinceau";
let rayon = 8;
let modifie = false;
let toile: HTMLCanvasElement;

/** Raster du tracé à la taille du masque : 1 = encre (pour le remplissage d’une zone fermée). */
async function rasteriser(d: Dessin): Promise<Uint8Array> {
  const svg = svgDessin(d).replace(/^<svg /, `<svg width="${l}" height="${h}" preserveAspectRatio="none" `);
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  img.src = url;
  try {
    await img.decode();
  } finally {
    URL.revokeObjectURL(url);
  }
  const c = new OffscreenCanvas(l, h);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, l, h);
  ctx.drawImage(img, 0, 0, l, h);
  const px = ctx.getImageData(0, 0, l, h).data;
  const r = new Uint8Array(l * h);
  for (let i = 0; i < r.length; i++) r[i] = px[i * 4] < 128 ? 1 : 0;
  return r;
}

function peindreToile() {
  const ctx = toile.getContext("2d")!;
  const img = ctx.createImageData(l, h);
  for (let i = 0; i < masque.length; i++) {
    const v = masque[i];
    if (!v) continue;
    const [r, g, b, a] = TEINTES[v].match(/[\d.]+/g)!.map(Number);
    img.data.set([r, g, b, Math.round(a * 255)], i * 4);
  }
  ctx.putImageData(img, 0, 0);
}

function point(e: PointerEvent): [number, number] {
  const b = toile.getBoundingClientRect();
  return [Math.floor(((e.clientX - b.left) / b.width) * l), Math.floor(((e.clientY - b.top) / b.height) * h)];
}

function tamponner(x: number, y: number) {
  const r = rayon;
  for (let j = Math.max(0, y - r); j <= Math.min(h - 1, y + r); j++)
    for (let i = Math.max(0, x - r); i <= Math.min(l - 1, x + r); i++) if ((i - x) ** 2 + (j - y) ** 2 <= r * r) masque[j * l + i] = niveau;
}

function remplir(x: number, y: number) {
  if (x < 0 || y < 0 || x >= l || y >= h) return;
  for (const p of zone(encre, l, h, x, y)) masque[p] = niveau;
}

function marquer() {
  modifie = true;
  section.querySelector<HTMLElement>("#etat-prof")!.textContent = "Modifications non enregistrées";
}

function preparerToile() {
  let dernier: [number, number] | null = null;
  toile.addEventListener("pointerdown", (e) => {
    toile.setPointerCapture(e.pointerId);
    const [x, y] = point(e);
    if (outil === "remplir") remplir(x, y);
    else {
      tamponner(x, y);
      dernier = [x, y];
    }
    peindreToile();
    marquer();
  });
  toile.addEventListener("pointermove", (e) => {
    if (!dernier || outil !== "pinceau") return;
    const [x, y] = point(e);
    const pas = Math.max(1, Math.ceil(Math.hypot(x - dernier[0], y - dernier[1]) / Math.max(1, rayon / 2)));
    for (let k = 1; k <= pas; k++) tamponner(Math.round(dernier[0] + ((x - dernier[0]) * k) / pas), Math.round(dernier[1] + ((y - dernier[1]) * k) / pas));
    dernier = [x, y];
    peindreToile();
  });
  const fin = () => (dernier = null);
  toile.addEventListener("pointerup", fin);
  toile.addEventListener("pointercancel", fin);
}

async function enregistrer() {
  if (!masque.some((v) => v)) {
    await supprimer("profondeurs", cle);
    annoncer("Aucune zone peinte : profondeurs effacées.");
  } else {
    await ecrire("profondeurs", { id: cle, largeur: l, hauteur: h, niveaux: coderMasque(masque), mm: mmNiveaux, modifie: new Date().toISOString() });
    annoncer("Profondeurs enregistrées. Le gabarit les montre en hachures.");
  }
  modifie = false;
  section.querySelector<HTMLElement>("#etat-prof")!.textContent = "Enregistré";
}

function boutonsNiveau(): string {
  return [0, 1, 2, 3]
    .map(
      (n) =>
        `<button class="ui-tabs__trigger" type="button" role="radio" aria-checked="${n === niveau}" data-niveau="${n}">${n ? `<span class="pastille-niveau" style="background:${TEINTES[n]}"></span>Niveau ${n}` : `${icone("gomme")}Gomme`}</button>`,
    )
    .join("");
}

function afficherOutils() {
  section.querySelector("#niveaux")!.innerHTML = boutonsNiveau();
  section.querySelectorAll<HTMLElement>("[data-outil]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.outil === outil)));
  section.querySelector<HTMLElement>("#champ-rayon")!.hidden = outil !== "pinceau";
}

export const vueProfondeurs: Vue = {
  async afficher(s, params) {
    section = s;
    const cible = params[0] ?? "";
    let titre = "";
    let retour = "#/atelier";
    let lienGabarit = "#/gabarit/frise";
    if (cible === "frise") {
      const f = friseCourante();
      dessin = f.sequence.length ? dessinFrise(f) : null;
      cle = "frise";
      titre = f.nom || "Frise de l’atelier";
    } else {
      const m = motif(cible);
      dessin = m ? dessinMotif(m, 100) : null;
      cle = `motif:${cible}`;
      titre = m?.nom ?? "";
      retour = `#/motif/${encodeURIComponent(cible)}`;
      lienGabarit = `#/gabarit/motif/${encodeURIComponent(cible)}`;
    }
    if (!dessin) {
      section.innerHTML = `<h1 id="t-profondeurs">Niveaux de profondeur</h1><div class="vide" style="margin-top:16px"><p>Choisissez d’abord un motif dans le catalogue, ou composez une frise dans l’atelier.</p><a class="ui-btn ui-btn--outline ui-btn--sm" href="#/catalogue">Catalogue</a></div>`;
      return;
    }
    ({ l, h } = tailleMasque(dessin.largeur, dessin.hauteur));
    const p = await lire("profondeurs", cle).catch(() => undefined);
    masque = p && p.largeur === l && p.hauteur === h ? decoderMasque(p.niveaux, l * h) : new Uint8Array(l * h);
    mmNiveaux = p?.mm ?? [...MM_DEFAUT];
    modifie = false;
    section.innerHTML = `
      <a class="ui-btn ui-btn--link retour" href="${retour}">${icone("retour")}${cible === "frise" ? "Atelier" : "Fiche du motif"}</a>
      <div class="tete-vue"><div><h1 id="t-profondeurs">Niveaux de profondeur</h1><p class="ui-note">${esc(titre)} · peignez les zones à creuser plus ou moins profond ; le gabarit les hachure.</p></div></div>
      <div class="gabarit">
        <div class="ui-card champs">
          <div class="ui-field"><span class="ui-label">Outil</span><div class="ui-tabs" role="radiogroup" aria-label="Outil">
            <button class="ui-tabs__trigger" type="button" role="radio" data-outil="pinceau">${icone("pinceau")}Pinceau</button>
            <button class="ui-tabs__trigger" type="button" role="radio" data-outil="remplir">${icone("seau")}Remplir une zone</button>
          </div></div>
          <div class="ui-field"><span class="ui-label">Niveau</span><div class="ui-tabs niveaux" role="radiogroup" aria-label="Niveau" id="niveaux"></div></div>
          <label class="ui-field" id="champ-rayon"><span class="ui-label">Taille du pinceau</span><input class="ui-slider" id="rayon" type="range" min="2" max="40" value="${rayon}" /></label>
          <fieldset class="ui-field" style="border:0;padding:0;margin:0"><legend class="ui-label">Profondeur de chaque niveau</legend>
            <div class="champ-ligne trois">${[0, 1, 2].map((i) => `<label class="ui-field"><span class="ui-note">Niveau ${i + 1}</span><span class="unite"><input class="ui-input" data-mm="${i}" type="number" inputmode="decimal" min="0.5" max="100" step="0.5" value="${mmNiveaux[i]}" /><span>mm</span></span></label>`).join("")}</div>
          </fieldset>
          <p class="ui-note" id="etat-prof" role="status">${p ? "Enregistré" : "Rien d’enregistré pour l’instant"}</p>
          <div class="rangee">
            <button class="ui-btn" type="button" id="enregistrer-prof">${icone("enregistrer")}Enregistrer</button>
            <button class="ui-btn ui-btn--outline" type="button" id="effacer-prof">${icone("poubelle")}Tout effacer</button>
          </div>
          <a class="ui-btn ui-btn--ghost ui-btn--sm" href="${lienGabarit}" style="justify-self:start">${icone("telecharger")}Gabarit avec hachures</a>
          ${p && (p.largeur !== l || p.hauteur !== h) ? `<p class="ui-note">La frise a changé de proportions depuis l’enregistrement : les zones ont été remises à zéro ici. Enregistrez pour remplacer les anciennes.</p>` : ""}
        </div>
        <div class="scene-profondeurs" style="aspect-ratio:${l} / ${h};width:min(100%, calc(75vh * ${(l / h).toFixed(3)}))">
          ${svgDessin(dessin, { ecran: true, attributs: 'aria-hidden="true" class="fond-profondeurs"' })}
          <canvas width="${l}" height="${h}" aria-label="Zone de peinture des niveaux de profondeur"></canvas>
        </div>
      </div>`;
    toile = section.querySelector("canvas")!;
    peindreToile();
    preparerToile();
    afficherOutils();
    encre = await rasteriser(dessin);
    section.onclick = async (e) => {
      const b = (e.target as Element).closest<HTMLElement>("button");
      if (!b) return;
      if (b.dataset.niveau) {
        niveau = Number(b.dataset.niveau) as typeof niveau;
        afficherOutils();
      } else if (b.dataset.outil) {
        outil = b.dataset.outil as typeof outil;
        afficherOutils();
      } else if (b.id === "enregistrer-prof") await enregistrer();
      else if (b.id === "effacer-prof" && (await confirmer("Tout effacer ?", "Les zones peintes sur ce dessin seront retirées.", "Effacer", true))) {
        masque.fill(0);
        peindreToile();
        await enregistrer();
      }
    };
    section.oninput = (e) => {
      const c = e.target as HTMLInputElement;
      if (c.id === "rayon") rayon = Number(c.value);
      else if (c.dataset.mm) {
        mmNiveaux[Number(c.dataset.mm)] = lireNombre(c, MM_DEFAUT[Number(c.dataset.mm)], 0.5, 100);
        marquer();
      }
    };
  },
  quitter() {
    if (modifie) void enregistrer();
  },
};
