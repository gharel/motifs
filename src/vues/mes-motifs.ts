// Mes motifs (spec 009) : liste, import d’une photo ou d’un SVG, nettoyage, vectorisation sur l’appareil, fiche.

import type { Point } from "../coeur/image";
import { binariser, gommer, niveauxDeGris, ramener, redresser, retirerTaches, seuilOtsu } from "../coeur/image";
import { cheminsDeSvg, vectoriser } from "../coeur/vectoriser";
import { AIRES, definirPersonnels, mesMotifs, ORDRE_AIRES, SUPPORTS, TYPES } from "../corpus";
import { annoncer, confirmer, esc, icone, identifiant, NBSP, pluriel } from "../outils";
import { retenirListeMotifs } from "../navigation";
import { ecrire, ecrireEnLot, lister } from "../stockage";
import type { AireOuAutre, MonMotif, Support, TypeMotif } from "../types";
import { basculerCompact, boutonCompact, carte, compact, gererVariantes } from "./catalogue";
import { remplirParLots } from "./lots";
import { cleMotif, type Entree, FILTRES_PERSO_VIDES, type FiltresPerso, filtresPersoActifs, filtrerPerso, lettre, nomEntree, regrouper, SOURCES_PERSO, type SourcePerso, sourcePerso } from "../coeur/entrees";
import type { Vue } from "./vue";

async function recharger() {
  definirPersonnels(await lister("mesMotifs"));
}

// ---------- Liste (specs 009 et 028 : lots, entrées regroupées, filtres) ----------

let filtresPerso: FiltresPerso = { ...FILTRES_PERSO_VIDES };
/** Mode édition (Modifier, Dupliquer, Supprimer sous chaque carte), le temps de la session. */
let modeEdition = false;

function boutonEdition(): string {
  return `<button class="ui-btn ui-btn--ghost ui-btn--sm" type="button" data-edition aria-pressed="${modeEdition}">${icone(modeEdition ? "coche" : "crayon")}${modeEdition ? "Terminer" : "Modifier la liste"}</button>`;
}

function lireFiltres(requete: URLSearchParams): FiltresPerso {
  const tri = requete.get("tri");
  return {
    texte: requete.get("q") ?? "",
    source: (requete.get("source") as FiltresPerso["source"]) ?? "",
    lettre: requete.get("lettre") ?? "",
    type: requete.get("type") ?? "",
    aire: requete.get("aire") ?? "",
    tri: tri === "nom" || tri === "livre" || tri === "num" ? tri : "recents",
  };
}

function ecrireAdressePerso() {
  const p = new URLSearchParams();
  if (filtresPerso.texte) p.set("q", filtresPerso.texte);
  for (const cle of ["source", "lettre", "type", "aire"] as const) if (filtresPerso[cle]) p.set(cle, filtresPerso[cle]);
  if (filtresPerso.tri !== "recents") p.set("tri", filtresPerso.tri);
  const q = p.toString();
  history.replaceState(null, "", `#/mes-motifs${q ? `?${q}` : ""}`);
}

function choix(id: string, libelle: string, valeurs: [string, string][], courant: string, tous: string | null): string {
  return `<select class="ui-select" id="${id}" aria-label="${esc(libelle)}">${tous !== null ? `<option value="">${esc(tous)}</option>` : ""}${valeurs
    .map(([v, l]) => `<option value="${esc(v)}"${v === courant ? " selected" : ""}>${esc(l)}</option>`)
    .join("")}</select>`;
}

function cartePerso(e: Entree<MonMotif>): string {
  const m = e.motif;
  const n = e.variantes.length;
  const nom = n > 1 ? nomEntree(m.nom) : m.nom;
  return `<div class="carte-perso">${carte(m, e.variantes)}<div class="rangee actions-perso">
    <a class="ui-btn ui-btn--ghost ui-btn--sm" href="#/import/${encodeURIComponent(m.id)}" aria-label="Modifier ${esc(m.nom)}">${icone("crayon")}Modifier</a>
    <button class="ui-btn ui-btn--ghost ui-btn--sm" type="button" data-dupliquer="${esc(m.id)}" aria-label="Dupliquer ${esc(m.nom)}">${icone("copier")}</button>
    <button class="ui-btn ui-btn--ghost ui-btn--sm" type="button" data-supprimer="${esc(m.id)}" aria-label="Supprimer ${esc(nom)}${n > 1 ? ` et ses ${n} variantes` : ""}">${icone("poubelle")}</button>
  </div></div>`;
}

function dessinerListe(section: HTMLElement, focusSur?: string) {
  const tout = mesMotifs();
  const resultats = filtrerPerso(tout, filtresPerso);
  const entrees = regrouper(resultats);
  const actifs = filtresPersoActifs(filtresPerso);
  const total = entrees.length === resultats.length ? pluriel(resultats.length, "motif") : `${pluriel(entrees.length, "entrée")} · ${pluriel(resultats.length, "motif")}`;
  section.querySelector(".compteur")!.innerHTML = `<span>${total}${actifs ? "" : " · inclus dans la sauvegarde (Réglages)"}</span>${
    actifs ? `<button class="ui-btn ui-btn--link ui-btn--sm" type="button" data-effacer>Effacer les filtres</button>` : ""
  }<span class="bascules">${boutonEdition()}${boutonCompact()}</span>`;
  const grille = section.querySelector(".grille")!;
  grille.classList.toggle("compacte", compact());
  grille.classList.toggle("edition", modeEdition);
  retenirListeMotifs("mes-motifs", entrees.map((e) => e.motif.id));
  remplirParLots(grille, entrees, cartePerso);
  const vide = section.querySelector<HTMLElement>(".vide-filtres")!;
  vide.hidden = entrees.length > 0;
  vide.innerHTML = `<p>Aucun de vos motifs ne correspond${filtresPerso.texte ? ` à «${NBSP}${esc(filtresPerso.texte)}${NBSP}»` : ""}. Essayez un autre mot (nom marquisien, nom français, sens) ou retirez un filtre.</p><button class="ui-btn ui-btn--outline ui-btn--sm" type="button" data-effacer>Effacer les filtres</button>`;
  ecrireAdressePerso();
  if (focusSur) section.querySelector<HTMLElement>(focusSur)?.focus();
}

function barreFiltres(liste: readonly MonMotif[]): string {
  const f = filtresPerso;
  const sources = (Object.keys(SOURCES_PERSO) as SourcePerso[]).filter((x) => liste.some((m) => sourcePerso(m.id) === x));
  const lettres = [...new Set(liste.map((m) => lettre(m.nom)))].sort();
  const types = (Object.keys(TYPES) as TypeMotif[]).filter((t) => liste.some((m) => m.type === t));
  const aires = ORDRE_AIRES.filter((a) => liste.some((m) => m.aire === a));
  const autre = liste.some((m) => m.aire === "autre");
  return `<div class="rangee barre-filtres">
      <label class="recherche"><span class="sr-only">Rechercher dans mes motifs</span>${icone("recherche")}
        <input class="ui-input" type="search" id="p-recherche" placeholder="Nom, nom français, sens${NBSP}: raie, protection…" value="${esc(f.texte)}" autocomplete="off" enterkeyhint="search" /></label>
      <div class="defilant selecteurs">
        ${sources.length > 1 ? choix("p-source", "Source", sources.map((x) => [x, SOURCES_PERSO[x]]), f.source, "Toutes les sources") : ""}
        ${choix("p-lettre", "Lettre initiale", lettres.map((l) => [l, l === "#" ? "Autre signe" : l]), f.lettre, "Toutes les lettres")}
        ${choix("p-type", "Sujet", types.map((t) => [t, TYPES[t]]), f.type, "Tous les sujets")}
        ${aires.length + (autre ? 1 : 0) > 1 ? choix("p-aire", "Aire", [...aires.map((a): [string, string] => [a, AIRES[a].nom]), ...(autre ? [["autre", "Autre"] as [string, string]] : [])], f.aire, "Toutes les aires") : ""}
        ${choix("p-tri", "Tri", [["recents", "Plus récents"], ["nom", "Par nom"], ["livre", "Ordre du livre"], ["num", "N° croissant"]], f.tri, null)}
      </div>
    </div>`;
}

export const vueMesMotifs: Vue = {
  async afficher(section, _params, requete) {
    await recharger().catch(() => {});
    filtresPerso = lireFiltres(requete ?? new URLSearchParams());
    const liste = mesMotifs();
    section.innerHTML = `
      <div class="tete-vue"><div><h1 id="t-mes-motifs">Mes motifs</h1><p class="ui-note">Vos relevés (pétroglyphe, objet de musée, dessin d’un aîné), vectorisés sur cet appareil et jamais envoyés.</p></div>
        <div class="rangee"><a class="ui-btn ui-btn--ghost ui-btn--sm" href="#/reglages/prive">${icone("cadenas")}Contenu privé</a><a class="ui-btn ui-btn--outline" href="#/editeur">${icone("pinceau")}Créer un motif</a><a class="ui-btn" href="#/import">${icone("photo")}Importer un motif</a></div></div>
      ${
        liste.length
          ? `<div class="catalogue liste-perso">${barreFiltres(liste)}<p class="compteur" aria-live="polite"></p><div class="grille"></div><div class="vide vide-filtres" hidden></div></div>`
          : `<div class="vide"><p>Aucun motif personnel pour l’instant. Photographiez un relevé (dessin à l’encre, estampage, photo d’objet bien contrastée) ou importez un SVG : il sera tracé ici, sur l’appareil. Vous pouvez aussi le dessiner.</p><div class="rangee"><a class="ui-btn ui-btn--outline ui-btn--sm" href="#/import">Importer un motif</a><a class="ui-btn ui-btn--outline ui-btn--sm" href="#/editeur">Créer un motif</a></div></div>`
      }`;
    if (liste.length) dessinerListe(section);
    if (!section.dataset.variantes) {
      gererVariantes(section);
      section.dataset.variantes = "1";
    }
    section.oninput = (e) => {
      const c = e.target as HTMLInputElement;
      if (c.id !== "p-recherche") return;
      filtresPerso = { ...filtresPerso, texte: c.value };
      dessinerListe(section);
    };
    section.onchange = (e) => {
      const c = e.target as HTMLSelectElement;
      const cle = ({ "p-source": "source", "p-lettre": "lettre", "p-type": "type", "p-aire": "aire", "p-tri": "tri" } as const)[c.id as "p-source"];
      if (!cle) return;
      filtresPerso = { ...filtresPerso, [cle]: c.value } as FiltresPerso;
      dessinerListe(section);
    };
    section.onclick = async (e) => {
      const cible = e.target as Element;
      if (cible.closest("[data-compact]")) {
        basculerCompact(section);
        section.querySelector<HTMLElement>("[data-compact]")?.focus();
        return;
      }
      if (cible.closest("[data-edition]")) {
        modeEdition = !modeEdition;
        section.querySelector(".grille")!.classList.toggle("edition", modeEdition);
        section.querySelector("[data-edition]")!.outerHTML = boutonEdition();
        section.querySelector<HTMLElement>("[data-edition]")?.focus();
        return;
      }
      if (cible.closest("[data-effacer]")) {
        filtresPerso = { ...FILTRES_PERSO_VIDES, tri: filtresPerso.tri };
        section.querySelector<HTMLInputElement>("#p-recherche")!.value = "";
        section.querySelectorAll<HTMLSelectElement>(".selecteurs select:not(#p-tri)").forEach((s) => (s.value = ""));
        dessinerListe(section, "#p-recherche");
        return;
      }
      const b = cible.closest<HTMLElement>("[data-dupliquer], [data-supprimer]");
      if (!b) return;
      const id = b.dataset.dupliquer ?? b.dataset.supprimer!;
      const m = mesMotifs().find((x) => x.id === id);
      if (!m) return;
      if (b.dataset.dupliquer) {
        const maintenant = new Date().toISOString();
        await ecrire("mesMotifs", { ...structuredClone(m), id: identifiant("perso"), nom: `${m.nom} (copie)`, cree: maintenant, modifie: maintenant });
        annoncer(`« ${m.nom} » dupliqué.`);
      } else {
        const cle = cleMotif(m);
        const variantes = mesMotifs().filter((x) => cleMotif(x) === cle);
        const nom = variantes.length > 1 ? nomEntree(m.nom) : m.nom;
        const texte = variantes.length > 1 ? `Ses ${variantes.length} variantes seront retirées de cet appareil. Les frises qui les utilisent les perdront.` : "Le motif sera retiré de cet appareil. Les frises qui l’utilisent le perdront.";
        if (!(await confirmer(`Supprimer « ${nom} » ?`, texte, "Supprimer", true))) return;
        await ecrireEnLot("mesMotifs", [], variantes.map((x) => x.id));
        annoncer(`« ${nom} » supprimé.`);
      }
      await vueMesMotifs.afficher(section, [], new URLSearchParams(location.hash.split("?")[1] ?? ""));
    };
  },
};

// ---------- Import ----------

type Etape = "photo" | "cadrer" | "nettoyer" | "trace" | "fiche";
const ETAPES: [Etape, string][] = [
  ["photo", "Photo ou SVG"],
  ["cadrer", "Cadrer"],
  ["nettoyer", "Seuil et nettoyage"],
  ["trace", "Tracé"],
  ["fiche", "Fiche"],
];
const MAX = 1600;

interface ImageBrute {
  rgba: Uint8ClampedArray;
  l: number;
  h: number;
}

interface Fiche {
  nom: string;
  aire: AireOuAutre;
  ile: string;
  type: TypeMotif;
  supports: Support[];
  sourceLibre: string;
  note: string;
}

const FICHE_VIDE: Fiche = { nom: "", aire: "autre", ile: "", type: "geometrique", supports: ["bois"], sourceLibre: "", note: "" };

let section: HTMLElement;
let etape: Etape = "photo";
let depuisSvg = false;
let source: ImageBrute | null = null;
let coins: Point[] = [];
let redresse: ImageBrute | null = null;
let gris: Uint8Array = new Uint8Array(0);
let efface: Uint8Array = new Uint8Array(0);
let masque: Uint8Array = new Uint8Array(0);
let seuil = 128;
let tailleMin = 40;
let rayonGomme = 16;
let trace: { d: string; viewBox: string; regle: "evenodd" | "nonzero" } | null = null;
let fiche: Fiche = { ...FICHE_VIDE };
let edition: MonMotif | null = null;

function etapes(): string {
  const i = ETAPES.findIndex(([e]) => e === etape);
  return `<ol class="etapes">${ETAPES.filter(([e]) => !(depuisSvg && (e === "cadrer" || e === "nettoyer")))
    .map(([e, l]) => {
      const j = ETAPES.findIndex(([x]) => x === e);
      return `<li class="${j < i ? "fait" : ""}"${e === etape ? ' aria-current="step"' : ""}>${l}</li>`;
    })
    .join("")}</ol>`;
}

function cadre(contenu: string): void {
  section.innerHTML = `
    <a class="ui-btn ui-btn--link retour" href="#/mes-motifs">${icone("retour")}Mes motifs</a>
    <div class="tete-vue"><div><h1 id="t-import">${edition ? `Modifier « ${esc(edition.nom)} »` : "Importer un motif"}</h1><p class="ui-note">Tout se passe sur cet appareil : la photo n’est envoyée nulle part.</p></div></div>
    <div class="ui-card pile">${etapes()}${contenu}</div>`;
}

function aller(e: Etape) {
  etape = e;
  if (e === "photo") afficherPhoto();
  else if (e === "cadrer") afficherCadrer();
  else if (e === "nettoyer") afficherNettoyer();
  else if (e === "trace") void afficherTrace();
  else afficherFiche();
  section.querySelector<HTMLElement>("h1")?.focus();
}

// Étape 1 : photo (appareil ou fichier) ou SVG.
function afficherPhoto() {
  cadre(`
    <p>Un relevé bien contrasté donne le meilleur tracé : dessin à l’encre, estampage, frottis au crayon, photo d’objet sous une lumière rasante.</p>
    <div class="rangee">
      <label class="ui-btn">${icone("photo")}Prendre une photo<input type="file" accept="image/*" capture="environment" id="fichier-photo" class="sr-only" /></label>
      <label class="ui-btn ui-btn--outline">${icone("image")}Choisir une image ou un SVG<input type="file" accept="image/*,.svg,image/svg+xml" id="fichier-image" class="sr-only" /></label>
    </div>
    <p class="ui-note" id="etat-import" role="status"></p>
    ${edition ? `<div class="rangee"><button class="ui-btn ui-btn--ghost" type="button" data-aller="fiche">Garder le tracé actuel</button></div>` : ""}`);
}

async function lireFichier(f: File) {
  const etat = section.querySelector<HTMLElement>("#etat-import");
  if (f.type === "image/svg+xml" || f.name.toLowerCase().endsWith(".svg")) {
    const t = cheminsDeSvg(await f.text());
    if (!t) {
      if (etat) etat.textContent = "Ce SVG ne contient aucune forme lisible (chemins, polygones, rectangles, cercles).";
      return;
    }
    depuisSvg = true;
    trace = t;
    if (!fiche.nom) fiche.nom = f.name.replace(/\.svg$/i, "");
    aller("trace");
    return;
  }
  try {
    const bmp = await createImageBitmap(f);
    const { l, h } = ramener(bmp.width, bmp.height, MAX);
    const c = new OffscreenCanvas(l, h);
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, l, h);
    ctx.drawImage(bmp, 0, 0, l, h);
    bmp.close();
    source = { rgba: ctx.getImageData(0, 0, l, h).data, l, h };
    const m = 0.04;
    coins = [
      [l * m, h * m],
      [l * (1 - m), h * m],
      [l * (1 - m), h * (1 - m)],
      [l * m, h * (1 - m)],
    ];
    depuisSvg = false;
    aller("cadrer");
  } catch {
    if (etat) etat.textContent = "Cette image n’a pas pu être lue. Essayez une photo JPEG, PNG ou WebP.";
  }
}

function toileDe(img: ImageBrute): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = img.l;
  c.height = img.h;
  c.getContext("2d")!.putImageData(new ImageData(new Uint8ClampedArray(img.rgba), img.l, img.h), 0, 0);
  return c;
}

// Étape 2 : cadrer et redresser par les quatre coins.
function afficherCadrer() {
  const s = source!;
  cadre(`
    <p class="ui-note">Placez les quatre poignées aux coins du motif (ou de la feuille) : la photo est recadrée et redressée comme vue de face.</p>
    <div class="boite-image cadrage"><div class="cadre-photo" style="aspect-ratio:${s.l} / ${s.h};--ratio:${(s.l / s.h).toFixed(3)}"><svg class="contour-coins" viewBox="0 0 ${s.l} ${s.h}" preserveAspectRatio="none" aria-hidden="true"><polygon fill="rgba(126,90,66,0.12)" stroke="var(--primary)" stroke-width="${Math.max(s.l, s.h) / 300}"/></svg>
      ${coins.map((_, i) => `<button class="poignee" type="button" data-coin="${i}" aria-label="Coin ${["haut gauche", "haut droit", "bas droit", "bas gauche"][i]} (flèches pour déplacer)"></button>`).join("")}</div></div>
    <div class="rangee fin">
      <button class="ui-btn ui-btn--outline" type="button" data-aller="photo">Autre photo</button>
      <button class="ui-btn" type="button" id="redresser">Redresser et continuer</button>
    </div>`);
  const cadrePhoto = section.querySelector<HTMLElement>(".cadre-photo")!;
  cadrePhoto.prepend(toileDe(s));
  const poly = section.querySelector("polygon")!;
  const placer = () => {
    poly.setAttribute("points", coins.map((p) => p.join(",")).join(" "));
    section.querySelectorAll<HTMLElement>("[data-coin]").forEach((b) => {
      const [x, y] = coins[Number(b.dataset.coin)];
      b.style.left = `${(x / s.l) * 100}%`;
      b.style.top = `${(y / s.h) * 100}%`;
    });
  };
  placer();
  let actif = -1;
  cadrePhoto.addEventListener("pointerdown", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("[data-coin]");
    if (!b) return;
    actif = Number(b.dataset.coin);
    cadrePhoto.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  cadrePhoto.addEventListener("pointermove", (e) => {
    if (actif < 0) return;
    const r = cadrePhoto.getBoundingClientRect();
    coins[actif] = [Math.min(s.l, Math.max(0, ((e.clientX - r.left) / r.width) * s.l)), Math.min(s.h, Math.max(0, ((e.clientY - r.top) / r.height) * s.h))];
    placer();
  });
  cadrePhoto.addEventListener("pointerup", () => (actif = -1));
  cadrePhoto.addEventListener("keydown", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("[data-coin]");
    if (!b) return;
    const pas = (e.shiftKey ? 0.05 : 0.01) * Math.max(s.l, s.h);
    const i = Number(b.dataset.coin);
    const d: Record<string, Point> = { ArrowLeft: [-pas, 0], ArrowRight: [pas, 0], ArrowUp: [0, -pas], ArrowDown: [0, pas] };
    if (!d[e.key]) return;
    e.preventDefault();
    coins[i] = [Math.min(s.l, Math.max(0, coins[i][0] + d[e.key][0])), Math.min(s.h, Math.max(0, coins[i][1] + d[e.key][1]))];
    placer();
  });
}

function faireRedresser() {
  const s = source!;
  const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const l0 = (dist(coins[0], coins[1]) + dist(coins[3], coins[2])) / 2;
  const h0 = (dist(coins[0], coins[3]) + dist(coins[1], coins[2])) / 2;
  const { l, h } = ramener(Math.max(8, Math.round(l0)), Math.max(8, Math.round(h0)), MAX);
  redresse = { rgba: redresser(s.rgba, s.l, s.h, coins, l, h), l, h };
  gris = niveauxDeGris(redresse.rgba);
  efface = new Uint8Array(l * h);
  seuil = seuilOtsu(gris);
  calculerMasque();
  aller("nettoyer");
}

function calculerMasque() {
  const r = redresse!;
  const brut = binariser(gris, seuil);
  for (let i = 0; i < brut.length; i++) if (efface[i]) brut[i] = 0;
  masque = retirerTaches(brut, r.l, r.h, tailleMin);
}

function dessinerMasque(c: HTMLCanvasElement) {
  const r = redresse!;
  const img = new ImageData(r.l, r.h);
  for (let i = 0; i < masque.length; i++) {
    const v = masque[i] ? 17 : efface[i] ? 236 : 255;
    img.data[i * 4] = v;
    img.data[i * 4 + 1] = masque[i] ? 17 : efface[i] ? 228 : 255;
    img.data[i * 4 + 2] = masque[i] ? 17 : efface[i] ? 220 : 255;
    img.data[i * 4 + 3] = 255;
  }
  c.getContext("2d")!.putImageData(img, 0, 0);
}

// Étape 3 : seuil, taches, gomme.
function afficherNettoyer() {
  const r = redresse!;
  cadre(`
    <div class="nettoyage">
      <div class="champs">
        <label class="ui-field"><span class="ui-label">Seuil <output id="val-seuil">${seuil}</output></span><input class="ui-slider" id="seuil" type="range" min="1" max="254" value="${seuil}" /><span class="ui-note">Plus haut : plus d’encre (les gris deviennent noirs).</span></label>
        <label class="ui-field"><span class="ui-label">Retirer les taches de moins de <output id="val-taches">${tailleMin}</output>${NBSP}px</span><input class="ui-slider" id="taches" type="range" min="0" max="600" step="5" value="${tailleMin}" /></label>
        <label class="ui-field"><span class="ui-label">Taille de la gomme</span><input class="ui-slider" id="gomme" type="range" min="4" max="80" value="${rayonGomme}" /><span class="ui-note">Frottez l’aperçu pour effacer une zone (ombre, texte, bord de feuille).</span></label>
        <div class="rangee"><button class="ui-btn ui-btn--outline ui-btn--sm" type="button" id="annuler-gomme">${icone("gomme")}Annuler les coups de gomme</button></div>
      </div>
      <div class="boite-image"><canvas width="${r.l}" height="${r.h}" class="toile-gomme" aria-label="Aperçu noir et blanc ; frottez pour gommer"></canvas></div>
    </div>
    <div class="rangee fin">
      <button class="ui-btn ui-btn--outline" type="button" data-aller="cadrer">Recadrer</button>
      <button class="ui-btn" type="button" data-aller="trace">Vectoriser</button>
    </div>`);
  const c = section.querySelector<HTMLCanvasElement>(".toile-gomme")!;
  dessinerMasque(c);
  let enCours = false;
  const point = (e: PointerEvent): Point => {
    const b = c.getBoundingClientRect();
    return [((e.clientX - b.left) / b.width) * r.l, ((e.clientY - b.top) / b.height) * r.h];
  };
  const frotter = (e: PointerEvent) => {
    const [x, y] = point(e);
    const rayon = (rayonGomme * r.l) / Math.max(1, c.getBoundingClientRect().width);
    gommer(efface, r.l, r.h, Math.round(x), Math.round(y), Math.round(rayon), 1);
    gommer(masque, r.l, r.h, Math.round(x), Math.round(y), Math.round(rayon), 0);
    dessinerMasque(c);
  };
  c.addEventListener("pointerdown", (e) => {
    enCours = true;
    c.setPointerCapture(e.pointerId);
    frotter(e);
  });
  c.addEventListener("pointermove", (e) => enCours && frotter(e));
  const fin = () => {
    if (!enCours) return;
    enCours = false;
    calculerMasque();
    dessinerMasque(c);
  };
  c.addEventListener("pointerup", fin);
  c.addEventListener("pointercancel", fin);
  let attente = 0;
  section.querySelector(".nettoyage")!.addEventListener("input", (e) => {
    const champ = e.target as HTMLInputElement;
    if (champ.id === "gomme") {
      rayonGomme = Number(champ.value);
      return;
    }
    if (champ.id === "seuil") seuil = Number(champ.value);
    if (champ.id === "taches") tailleMin = Number(champ.value);
    section.querySelector("#val-seuil")!.textContent = String(seuil);
    section.querySelector("#val-taches")!.textContent = String(tailleMin);
    clearTimeout(attente);
    attente = window.setTimeout(() => {
      calculerMasque();
      dessinerMasque(c);
    }, 60);
  });
  section.querySelector("#annuler-gomme")!.addEventListener("click", () => {
    efface.fill(0);
    calculerMasque();
    dessinerMasque(c);
  });
}

// Étape 4 : tracé vectoriel, comparé au nettoyage.
async function afficherTrace() {
  if (!depuisSvg) {
    cadre(`<p role="status">Vectorisation en cours…</p>`);
    await new Promise((r) => setTimeout(r, 30));
    const t0 = performance.now();
    const v = vectoriser(masque, redresse!.l, redresse!.h);
    const duree = performance.now() - t0;
    if (!v) {
      cadre(`<p>Aucune encre à tracer : baissez le seuil ou réduisez le retrait des taches.</p><div class="rangee"><button class="ui-btn" type="button" data-aller="nettoyer">Revenir au nettoyage</button></div>`);
      return;
    }
    trace = { ...v, regle: "evenodd" };
    console.info(`Vectorisation : ${Math.round(duree)} ms`);
  }
  const t = trace!;
  cadre(`
    <div class="cote-a-cote">
      ${depuisSvg ? "" : `<figure><div class="boite-image"><canvas width="${redresse!.l}" height="${redresse!.h}" class="apercu-masque"></canvas></div><figcaption>Nettoyé</figcaption></figure>`}
      <figure><div class="boite-image"><svg viewBox="${t.viewBox}" role="img" aria-label="Tracé vectoriel"><path d="${t.d}" fill-rule="${t.regle}" fill="var(--encre)"/></svg></div><figcaption>Tracé vectoriel${depuisSvg ? " (SVG importé)" : ""}</figcaption></figure>
    </div>
    <div class="rangee fin">
      <button class="ui-btn ui-btn--outline" type="button" data-aller="${depuisSvg ? "photo" : "nettoyer"}">${depuisSvg ? "Autre fichier" : "Reprendre le nettoyage"}</button>
      <button class="ui-btn" type="button" data-aller="fiche">Continuer vers la fiche</button>
    </div>`);
  const c = section.querySelector<HTMLCanvasElement>(".apercu-masque");
  if (c) dessinerMasque(c);
}

// Étape 5 : fiche.
function afficherFiche() {
  const t = trace!;
  const f = fiche;
  const opts = (valeurs: [string, string][], courant: string) => valeurs.map(([v, l]) => `<option value="${v}"${v === courant ? " selected" : ""}>${esc(l)}</option>`).join("");
  cadre(`
    <form class="fiche-perso" id="form-fiche" novalidate>
      <div class="boite-image petite"><svg viewBox="${t.viewBox}" role="img" aria-label="Tracé"><path d="${t.d}" fill-rule="${t.regle}" fill="var(--encre)"/></svg></div>
      <div class="champs">
        <label class="ui-field"><span class="ui-label">Nom</span><input class="ui-input" name="nom" required maxlength="80" value="${esc(f.nom)}" placeholder="ex. : pétroglyphe de la vallée de…" /></label>
        <div class="champ-ligne">
          <label class="ui-field"><span class="ui-label">Aire</span><select class="ui-select" name="aire">${opts([...ORDRE_AIRES, "autre" as const].map((a) => [a, AIRES[a].nom]), f.aire)}</select></label>
          <label class="ui-field"><span class="ui-label">Île ou lieu</span><input class="ui-input" name="ile" maxlength="60" value="${esc(f.ile)}" /></label>
        </div>
        <label class="ui-field"><span class="ui-label">Type</span><select class="ui-select" name="type">${opts(Object.entries(TYPES), f.type)}</select></label>
        <fieldset class="ui-field cases"><legend class="ui-label">Supports</legend>${Object.entries(SUPPORTS)
          .map(([v, l]) => `<label class="case"><input type="checkbox" name="supports" value="${v}"${f.supports.includes(v as Support) ? " checked" : ""} />${esc(l)}</label>`)
          .join("")}</fieldset>
        <label class="ui-field"><span class="ui-label">Source</span><input class="ui-input" name="sourceLibre" maxlength="200" value="${esc(f.sourceLibre)}" placeholder="ex. : relevé personnel, musée de Tahiti et des îles, 2026" /><span class="ui-note">Conseillée : d’où vient ce motif, qui l’a transmis.</span></label>
        <label class="ui-field"><span class="ui-label">Note</span><textarea class="ui-textarea" name="note" rows="3" maxlength="2000">${esc(f.note)}</textarea></label>
        <p class="ui-note">Ce motif reste sur cet appareil : il n’est jamais envoyé ni mis dans un lien de partage.</p>
        <div class="rangee fin">
          <button class="ui-btn ui-btn--outline" type="button" data-aller="photo">${edition ? "Remplacer le tracé" : "Recommencer"}</button>
          <button class="ui-btn" type="submit">${icone("enregistrer")}Enregistrer</button>
        </div>
      </div>
    </form>`);
  const form = section.querySelector<HTMLFormElement>("#form-fiche")!;
  form.addEventListener("input", () => lireForm(form));
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    lireForm(form);
    const champNom = form.elements.namedItem("nom") as HTMLInputElement;
    if (!fiche.nom.trim()) {
      champNom.setAttribute("aria-invalid", "true");
      champNom.focus();
      annoncer("Donnez un nom au motif.");
      return;
    }
    await enregistrer();
  });
}

function lireForm(form: HTMLFormElement) {
  const d = new FormData(form);
  fiche = {
    nom: String(d.get("nom") ?? "").trim(),
    aire: String(d.get("aire")) as AireOuAutre,
    ile: String(d.get("ile") ?? "").trim(),
    type: String(d.get("type")) as TypeMotif,
    supports: d.getAll("supports").map(String) as Support[],
    sourceLibre: String(d.get("sourceLibre") ?? "").trim(),
    note: String(d.get("note") ?? "").trim(),
  };
}

async function enregistrer() {
  const maintenant = new Date().toISOString();
  const t = trace!;
  const m: MonMotif = {
    id: edition?.id ?? identifiant("perso"),
    ...(edition?.num != null ? { num: edition.num } : {}),
    nom: fiche.nom,
    autresNoms: [],
    langue: null,
    aire: fiche.aire,
    ile: fiche.ile || null,
    type: fiche.type,
    supports: fiche.supports.length ? fiche.supports : ["autre"],
    dires: [],
    releve: { source: "personnel" },
    objets: [],
    usage: "personnel",
    licenceTrace: "",
    trace: { viewBox: t.viewBox, d: t.d, remplissage: t.regle },
    personnel: true,
    sourceLibre: fiche.sourceLibre,
    note: fiche.note,
    cree: edition?.cree ?? maintenant,
    modifie: maintenant,
  };
  await ecrire("mesMotifs", m);
  await recharger();
  annoncer(`« ${m.nom} » enregistré dans Mes motifs.`);
  location.hash = `#/motif/${encodeURIComponent(m.id)}`;
}

let pret = false;
function preparer() {
  section.addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("[data-aller]");
    if (b) aller(b.dataset.aller as Etape);
    else if ((e.target as Element).closest("#redresser")) faireRedresser();
  });
  section.addEventListener("change", (e) => {
    const c = e.target as HTMLInputElement;
    if ((c.id === "fichier-photo" || c.id === "fichier-image") && c.files?.[0]) void lireFichier(c.files[0]);
  });
  pret = true;
}

export const vueImport: Vue = {
  async afficher(s, params) {
    section = s;
    if (!pret) preparer();
    await recharger().catch(() => {});
    edition = params[0] ? (mesMotifs().find((m) => m.id === params[0]) ?? null) : null;
    source = redresse = null;
    depuisSvg = false;
    if (edition) {
      trace = { d: edition.trace.d, viewBox: edition.trace.viewBox, regle: edition.trace.remplissage };
      fiche = { nom: edition.nom, aire: edition.aire, ile: edition.ile ?? "", type: edition.type, supports: [...edition.supports], sourceLibre: edition.sourceLibre, note: edition.note };
      depuisSvg = true;
      etape = "fiche";
      afficherFiche();
    } else {
      trace = null;
      fiche = { ...FICHE_VIDE, supports: [...FICHE_VIDE.supports] };
      etape = "photo";
      afficherPhoto();
    }
  },
};
