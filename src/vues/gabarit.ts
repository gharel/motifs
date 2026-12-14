// Gabarit à l’échelle (spec 007) : taille, format, découpage en feuilles, PDF, SVG, PNG 300 ppp.

import { gabaritPdf, mettreAEchelle, type OptionsGabarit } from "../coeur/gabarit";
import { FORMATS, meilleureOrientation, tuiler, type Format, type Orientation } from "../coeur/tuilage";
import { AIRES, motif, USAGES } from "../corpus";
import { dessinFrise, dessinMotif, enrouler, piedDe, svgDessin, type Dessin } from "../dessin";
import { friseCourante } from "../etat-atelier";
import { annoncer, dialogue, esc, FINE, icone, lireNombre, mm, NBSP, nomDeFichier, nombre, telecharger } from "../outils";
import { ecrireReglage, reglage } from "../stockage";
import type { Motif } from "../types";
import { enroulementCourant } from "./atelier";
import { dessinGabaritTatouage, tatouageCourant } from "../tatouage";
import { motifsDe } from "../coeur/tatouage";
import { profondeursPour } from "./profondeurs";
import type { Vue } from "./vue";

interface Reglages {
  mode: "hauteur" | "largeur" | "echelle";
  valeur: number;
  format: Format;
  orientation: Orientation | "auto";
  recouvrement: number;
  style: "plein" | "contour";
  epaisseurContour: number;
  negatif: boolean;
  axes: boolean;
  profondeurs: boolean;
}

const DEFAUT: Reglages = { mode: "hauteur", valeur: 200, format: "a4", orientation: "auto", recouvrement: 10, style: "plein", epaisseurContour: 0.5, negatif: false, axes: false, profondeurs: true };

let section: HTMLElement;
let r: Reglages = { ...DEFAUT };
let source: { type: "motif" | "frise" | "developpe" | "tatouage"; id?: string } = { type: "frise" };

/** Dessin de base (avant mise à l’échelle) et son titre. */
async function dessinDeBase(): Promise<{ d: Dessin; titre: string; retour: string; naturel: boolean } | null> {
  if (source.type === "motif") {
    const m = motif(source.id ?? "");
    if (!m) return null;
    const d = dessinMotif(m, 100);
    const z = r.profondeurs ? await profondeursPour(`motif:${m.id}`, d) : null;
    return { d: z ?? d, titre: m.nom, retour: `#/motif/${encodeURIComponent(m.id)}`, naturel: false };
  }
  if (source.type === "tatouage") {
    const t = tatouageCourant();
    if (!motifsDe(t).length) return null;
    const d = dessinGabaritTatouage(t, t.nom);
    return { d, titre: d.titre, retour: "#/atelier", naturel: true };
  }
  const f = friseCourante();
  if (!f.sequence.length) return null;
  const frise = { ...f, negatif: r.negatif };
  if (source.type === "frise") {
    const d = dessinFrise(frise);
    const z = r.profondeurs ? await profondeursPour("frise", d) : null;
    return { d: z ?? d, titre: f.nom || "Frise", retour: "#/atelier", naturel: true };
  }
  const res = enrouler(frise, enroulementCourant());
  return res ? { d: res.dessin, titre: res.dessin.titre, retour: "#/atelier", naturel: true } : null;
}

function echelle(d: Dessin, naturel: boolean): number {
  if (r.mode === "echelle" || naturel) return (naturel && r.mode !== "echelle" ? 100 : r.valeur) / 100;
  return r.mode === "hauteur" ? r.valeur / d.hauteur : r.valeur / d.largeur;
}

function motifsAAvertir(ids: string[]): Motif[] {
  const vus = new Set<string>(JSON.parse(sessionStorage.getItem("motifs:avertis") ?? "[]"));
  return [...new Set(ids)].map((id) => motif(id)).filter((m): m is Motif => !!m && m.usage === "accord-coutumier" && !vus.has(m.id));
}

/** Textes d’avertissement des aires concernées, sans doublon (Vanuatu, Samoa, clans kanak…). */
function textesAvantExport(motifs: Motif[]): string[] {
  const textes = USAGES["accord-coutumier"].avantExport ?? {};
  return [...new Set(motifs.map((m) => textes[m.aire] ?? Object.values(textes)[0]).filter(Boolean))];
}

/** Avertissement avant le premier export de la session pour un motif à accord coutumier (ADR 0003). */
export async function avertirAvantExport(ids: string[]): Promise<boolean> {
  const liste = motifsAAvertir(ids);
  if (!liste.length) return true;
  const textes = textesAvantExport(liste);
  const ok = await dialogue(
    `<h2>Avant d’exporter</h2>${textes.map((t) => `<p>${esc(t)}</p>`).join("")}<p class="cite">${liste.map((m) => `${esc(m.nom)} (${esc(AIRES[m.aire].nom)})`).join(", ")}</p>
     <div class="rangee fin"><button class="ui-btn ui-btn--outline" value="">Annuler</button><button class="ui-btn" value="ok">J’ai compris</button></div>`,
  );
  if (ok !== "ok") return false;
  const vus = new Set<string>(JSON.parse(sessionStorage.getItem("motifs:avertis") ?? "[]"));
  liste.forEach((m) => vus.add(m.id));
  sessionStorage.setItem("motifs:avertis", JSON.stringify([...vus]));
  return true;
}

const radio = (nom: string, valeurs: [string, string][], courant: string, etiquette: string) =>
  `<div class="ui-tabs" role="radiogroup" aria-label="${esc(etiquette)}" data-radio="${nom}">${valeurs
    .map(([v, l]) => `<button class="ui-tabs__trigger" type="button" role="radio" aria-checked="${v === courant}" data-v="${v}">${esc(l)}</button>`)
    .join("")}</div>`;

async function dessiner() {
  const base = await dessinDeBase();
  if (!base) {
    section.innerHTML = `<a class="ui-btn ui-btn--link retour" href="#/atelier">${icone("retour")}Atelier</a><h1 id="t-gabarit">Gabarit à l’échelle</h1>
      <div class="vide" style="margin-top:16px"><p>Rien à imprimer : choisissez un motif dans le catalogue, ou composez une frise dans l’atelier.</p><a class="ui-btn ui-btn--outline ui-btn--sm" href="#/catalogue">Catalogue</a></div>`;
    return;
  }
  const k = echelle(base.d, base.naturel);
  const d = mettreAEchelle(base.d, k, source.type === "motif" && r.negatif);
  const orientation: Orientation = r.orientation === "auto" ? meilleureOrientation(d.largeur, d.hauteur, r.format, r.recouvrement) : r.orientation;
  const t = tuiler(d.largeur, d.hauteur, r.format, orientation, r.recouvrement);
  const n = t.feuilles.length;
  const pied = piedDe(d.motifs);
  const valeurLibelle = r.mode === "hauteur" ? "Hauteur" : r.mode === "largeur" ? "Largeur" : "Échelle";
  const taillePage = Math.max(6, Math.min(t.fenetre.l, t.fenetre.h) / 14);
  const grille = t.feuilles
    .map(
      (f) =>
        `<rect x="${f.x}" y="${f.y}" width="${t.fenetre.l}" height="${t.fenetre.h}" fill="none" stroke="var(--primary)" stroke-width="${Math.max(0.6, t.couvert.l / 400)}" stroke-dasharray="6 4"/><text x="${f.x + taillePage * 0.4}" y="${f.y + taillePage * 1.2}" font-size="${taillePage}" fill="var(--primary)" stroke="var(--muted)" stroke-width="${taillePage / 5}" paint-order="stroke" font-family="sans-serif" font-weight="600">${f.ligne}-${f.colonne}</text>`,
    )
    .join("");
  const apercu = svgDessin(d, { contour: r.style === "contour" ? r.epaisseurContour : null })
    .replace(/^<svg[^>]*>/, "")
    .replace(/<\/svg>$/, "");
  const melange = new Set(d.motifs.map((id) => motif(id)?.aire)).size > 1;
  section.innerHTML = `
    <a class="ui-btn ui-btn--link retour" href="${base.retour}">${icone("retour")}${source.type === "motif" ? "Fiche du motif" : "Atelier"}</a>
    <div class="tete-vue"><div><h1 id="t-gabarit">Gabarit à l’échelle</h1><p class="ui-note">${source.type === "motif" ? esc(pied) : `${esc(base.titre)}${source.type === "developpe" || source.type === "tatouage" ? "" : ` · ${esc(pied)}`}`}</p></div></div>
    <div class="gabarit">
      <div class="ui-card champs">
        ${base.naturel ? `<p class="ui-note">${source.type === "tatouage" ? "Taille du développé" : "Taille de la frise"}${FINE}: ${mm(base.d.largeur, 0)}${FINE}×${FINE}${mm(base.d.hauteur, 0)}. Changez-la dans l’atelier, ou appliquez une échelle.</p>` : radio("mode", [["hauteur", "Hauteur"], ["largeur", "Largeur"], ["echelle", "Échelle"]], r.mode, "Taille voulue")}
        ${
          base.naturel && r.mode !== "echelle"
            ? `<button class="ui-btn ui-btn--outline ui-btn--sm" type="button" data-radio-simple="mode" data-v="echelle" style="justify-self:start">Appliquer une échelle</button>`
            : `<label class="ui-field"><span class="ui-label">${valeurLibelle}</span><span class="unite"><input class="ui-input" id="valeur" type="number" inputmode="decimal" min="1" step="1" value="${r.valeur}" /><span>${r.mode === "echelle" ? "%" : "mm"}</span></span></label>`
        }
        <div class="champ-ligne">
          <label class="ui-field"><span class="ui-label">Format</span><select class="ui-select" id="format">${(Object.keys(FORMATS) as Format[]).map((f) => `<option value="${f}"${f === r.format ? " selected" : ""}>${FORMATS[f].nom}</option>`).join("")}</select></label>
          <label class="ui-field"><span class="ui-label">Orientation</span><select class="ui-select" id="orientation">${[["auto", "La meilleure"], ["portrait", "Portrait"], ["paysage", "Paysage"]].map(([v, l]) => `<option value="${v}"${v === r.orientation ? " selected" : ""}>${l}</option>`).join("")}</select></label>
        </div>
        <label class="ui-field"><span class="ui-label">Recouvrement pour le collage</span><span class="unite"><input class="ui-input" id="recouvrement" type="number" inputmode="decimal" min="0" max="40" step="1" value="${r.recouvrement}" /><span>mm</span></span></label>
        <div class="ui-field"><span class="ui-label">Style</span>${radio("style", [["plein", "Plein (noir = à creuser)"], ["contour", "Contour seul"]], r.style, "Style")}</div>
        ${r.style === "contour" ? `<label class="ui-field"><span class="ui-label">Épaisseur du contour</span><span class="unite"><input class="ui-input" id="epaisseurContour" type="number" inputmode="decimal" min="0.1" max="5" step="0.1" value="${r.epaisseurContour}" /><span>mm</span></span></label>` : ""}
        <label class="rangee" style="justify-content:space-between"><span class="ui-label">Négatif (fond plein)</span><input class="ui-switch" type="checkbox" role="switch" id="negatif" ${r.negatif ? "checked" : ""} /></label>
        <label class="rangee" style="justify-content:space-between"><span class="ui-label">Axes et repère de centre</span><input class="ui-switch" type="checkbox" role="switch" id="axes" ${r.axes ? "checked" : ""} /></label>
        ${base.d.profondeurs?.length ? `<label class="rangee" style="justify-content:space-between"><span class="ui-label">Hachures des profondeurs</span><input class="ui-switch" type="checkbox" role="switch" id="profondeurs" ${r.profondeurs ? "checked" : ""} /></label>` : ""}
        <p class="ui-note">Chaque feuille porte une règle de contrôle de 50${NBSP}mm : imprimez à 100${NBSP}% (taille réelle), puis mesurez-la.</p>
        <div class="rangee">
          <button class="ui-btn" type="button" id="pdf">${icone("telecharger")}Télécharger le PDF</button>
          <button class="ui-btn ui-btn--outline" type="button" id="svg">SVG à l’échelle</button>
          <button class="ui-btn ui-btn--outline" type="button" id="png">PNG 300${NBSP}ppp</button>
        </div>
        <div class="rangee outils-motif">
          <a class="ui-btn ui-btn--ghost ui-btn--sm" href="${source.type === "motif" ? `#/calque/motif/${encodeURIComponent(source.id ?? "")}` : `#/calque/${source.type}`}">${icone("pleinecran")}Calque à l’écran</a>
          ${source.type !== "developpe" && source.type !== "tatouage" ? `<a class="ui-btn ui-btn--ghost ui-btn--sm" href="#/profondeurs/${source.type === "motif" ? encodeURIComponent(source.id ?? "") : "frise"}">${icone("couches")}Niveaux de profondeur</a>` : ""}
        </div>
      </div>
      <div class="pile">
        <p style="font-weight:600">${n} feuille${n > 1 ? "s" : ""} ${FORMATS[r.format].nom} ${orientation === "paysage" ? "paysage" : "portrait"} (${t.colonnes}${FINE}×${FINE}${t.lignes}) pour ${nombre(d.largeur, 0)}${FINE}×${FINE}${mm(d.hauteur, 0)}, plus le plan d’assemblage</p>
        ${melange ? `<div class="ui-alert alerte-usage" role="note">${icone("alerte")}<div class="ui-alert__title">Ce gabarit mélange des motifs de plusieurs aires.</div><div class="ui-alert__description">Le pied de chaque feuille cite chaque motif et sa source.</div></div>` : ""}
        <div class="feuilles"><svg viewBox="-4 -4 ${t.couvert.l + 8} ${t.couvert.h + 8}" role="img" aria-label="Découpage en ${n} feuilles"><rect x="0" y="0" width="${t.couvert.l}" height="${t.couvert.h}" fill="#fff"/><g transform="translate(${t.decalage.x} ${t.decalage.y})">${apercu}</g>${grille}</svg></div>
      </div>
    </div>`;
  // Mémorisé pour les boutons d’export.
  courant = { d, titre: base.titre, orientation, pied };
}

let courant: { d: Dessin; titre: string; orientation: Orientation; pied: string } | null = null;

async function exporterPdf() {
  if (!courant || !(await avertirAvantExport(courant.d.motifs))) return;
  const accords = courant.d.motifs.map((id) => motif(id)).filter((m): m is Motif => m?.usage === "accord-coutumier");
  const o: OptionsGabarit = {
    format: r.format,
    orientation: courant.orientation,
    recouvrement: r.recouvrement,
    style: r.style,
    epaisseurContour: r.epaisseurContour,
    negatif: r.negatif,
    axes: r.axes,
    pied: courant.pied,
    avertissement: accords.length ? textesAvantExport(accords).join(" ") : undefined,
  };
  const { octets } = gabaritPdf(courant.d, o, courant.titre);
  telecharger(new Blob([octets as BlobPart], { type: "application/pdf" }), `gabarit-${nomDeFichier(courant.titre)}.pdf`);
}

function svgExport(): string {
  const d = courant!.d;
  const svg = svgDessin(d, { reel: true, contour: r.style === "contour" ? r.epaisseurContour : null });
  return svg.replace(/^<svg([^>]*)>/, `<svg$1><title>${esc(courant!.titre)}</title><desc>${esc(courant!.pied)} · Motifs, tracés CC BY 4.0</desc>`);
}

async function exporterSvg() {
  if (!courant || !(await avertirAvantExport(courant.d.motifs))) return;
  telecharger(new Blob([svgExport()], { type: "image/svg+xml" }), `${nomDeFichier(courant.titre)}.svg`);
}

async function exporterPng() {
  if (!courant || !(await avertirAvantExport(courant.d.motifs))) return;
  const ppmm = 300 / 25.4;
  let l = Math.round(courant.d.largeur * ppmm), h = Math.round(courant.d.hauteur * ppmm);
  const max = 16000;
  let note = "";
  if (l > max || h > max || l * h > 120e6) {
    const k = Math.min(max / l, max / h, Math.sqrt(120e6 / (l * h)));
    l = Math.round(l * k);
    h = Math.round(h * k);
    note = ` (réduit à ${Math.round(300 * k)} ppp : trop grand pour le navigateur)`;
  }
  const image = new Image();
  const url = URL.createObjectURL(new Blob([svgExport().replace(/width="[^"]+mm" height="[^"]+mm"/, `width="${l}" height="${h}"`)], { type: "image/svg+xml" }));
  image.src = url;
  await image.decode();
  const toile = document.createElement("canvas");
  toile.width = l;
  toile.height = h;
  const ctx = toile.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, l, h);
  ctx.drawImage(image, 0, 0, l, h);
  URL.revokeObjectURL(url);
  const blob = await new Promise<Blob | null>((ok) => toile.toBlob(ok, "image/png"));
  if (blob) telecharger(blob, `${nomDeFichier(courant.titre)}-300ppp.png`);
  if (note) annoncer(`PNG exporté${note}.`);
}

let pret = false;
function preparer() {
  section.addEventListener("click", async (e) => {
    const cible = e.target as Element;
    const radioBtn = cible.closest<HTMLElement>("[data-radio] [data-v], [data-radio-simple]");
    if (radioBtn) {
      const nom = (radioBtn.closest<HTMLElement>("[data-radio]")?.dataset.radio ?? radioBtn.dataset.radioSimple) as keyof Reglages;
      const v = radioBtn.dataset.v!;
      if (nom === "mode") {
        r.mode = v as Reglages["mode"];
        r.valeur = r.mode === "echelle" ? 100 : r.mode === "hauteur" ? courant?.d.hauteur ?? 200 : courant?.d.largeur ?? 200;
        r.valeur = Math.round(r.valeur);
      } else if (nom === "style") r.style = v as Reglages["style"];
      ecrireReglage("gabarit", r);
      await dessiner();
      return;
    }
    const id = cible.closest("button")?.id;
    if (id === "pdf") await exporterPdf();
    else if (id === "svg") await exporterSvg();
    else if (id === "png") await exporterPng();
  });
  section.addEventListener("change", async (e) => {
    const c = e.target as HTMLInputElement;
    if (c.id === "valeur") r.valeur = lireNombre(c, r.valeur, 1, 100000);
    else if (c.id === "format") r.format = c.value as Format;
    else if (c.id === "orientation") r.orientation = c.value as Reglages["orientation"];
    else if (c.id === "recouvrement") r.recouvrement = lireNombre(c, 10, 0, 40);
    else if (c.id === "epaisseurContour") r.epaisseurContour = lireNombre(c, 0.5, 0.1, 5);
    else if (c.id === "negatif") r.negatif = c.checked;
    else if (c.id === "axes") r.axes = c.checked;
    else if (c.id === "profondeurs") r.profondeurs = c.checked;
    else return;
    ecrireReglage("gabarit", r);
    const focus = c.id;
    await dessiner();
    section.querySelector<HTMLElement>(`#${focus}`)?.focus();
  });
  pret = true;
}

export const vueGabarit: Vue = {
  async afficher(s, params) {
    section = s;
    r = { ...DEFAUT, ...reglage<Partial<Reglages>>("gabarit", {}) };
    const type = params[0] === "motif" ? "motif" : params[0] === "developpe" ? "developpe" : params[0] === "tatouage" ? "tatouage" : "frise";
    source = { type, id: params[1] };
    if (type === "motif") {
      const m = motif(params[1] ?? "");
      if (m && r.mode !== "echelle") r.valeur = r.mode === "hauteur" ? Math.max(r.valeur, 20) : r.valeur;
    } else if (r.mode !== "echelle") r.mode = "hauteur";
    if (!pret) preparer();
    await dessiner();
  },
};
