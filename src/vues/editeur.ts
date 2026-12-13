// Éditeur vectoriel (spec 031) : créer un motif, retoucher un motif personnel, éditer une copie d’un motif du corpus.
// Les formes restent éditables (champ `edition`) ; le tracé enregistré est rendu puis vectorisé comme une photo.

import type { Matrice } from "../coeur/chemin";
import { appliquer, multiplier } from "../coeur/chemin";
import {
  boiteFormes,
  contoursDeTrace,
  dLocal,
  echelle,
  enPoints,
  estTrait,
  type Forme,
  Historique,
  inverse,
  lireEdition,
  lignes,
  nouvelId,
  type Pt,
  rotation,
  simplifier,
  simplifierFerme,
  type Symetrie,
  symetriques,
  TAILLE,
  toucher,
  translation,
  distanceSegment,
} from "../coeur/editeur";
import { PREFIXES_PRIVES } from "../coeur/prive";
import { vectoriser } from "../coeur/vectoriser";
import { AIRES, definirPersonnels, motif, ORDRE_AIRES, referenceReleve, SUPPORTS, TYPES } from "../corpus";
import { annoncer, confirmer, esc, icone, identifiant, NBSP } from "../outils";
import { ecrire, lister } from "../stockage";
import type { AireOuAutre, MonMotif, Motif, Support, TypeMotif } from "../types";
import type { Vue } from "./vue";

type Outil = "selection" | "points" | "trait" | "ligne" | "ellipse" | "rectangle" | "polygone" | "spirale";

const OUTILS: { id: Outil; nom: string; icone: string; touche: string }[] = [
  { id: "selection", nom: "Sélection", icone: "selection", touche: "V" },
  { id: "points", nom: "Points", icone: "points", touche: "A" },
  { id: "trait", nom: "Trait à main levée", icone: "pinceau", touche: "B" },
  { id: "ligne", nom: "Ligne brisée", icone: "ligne", touche: "L" },
  { id: "ellipse", nom: "Cercle, anneau, ellipse", icone: "ellipse", touche: "E" },
  { id: "rectangle", nom: "Rectangle", icone: "rectangle", touche: "R" },
  { id: "polygone", nom: "Polygone, étoile", icone: "polygone", touche: "P" },
  { id: "spirale", nom: "Spirale", icone: "spirale", touche: "S" },
];

const PAS_GRILLE = 25;

interface Fiche {
  nom: string;
  aire: AireOuAutre;
  type: TypeMotif;
  supports: Support[];
  sourceLibre: string;
  note: string;
}

let section: HTMLElement;
let plan: SVGSVGElement;
let formes: Forme[] = [];
let hist = new Historique<string>("[]");
let outil: Outil = "trait";
let selection = new Set<string>();
let pointChoisi: { anneau: number; i: number } | null = null;
let sale = false;
let vue = { x: -40, y: -40, l: TAILLE + 80 };
let origine: MonMotif | null = null; // motif personnel édité en place
let modele: Motif | null = null; // motif du corpus dont on édite une copie
let fiche: Fiche;
const reglages = { epaisseur: 18, interieur: 0, rayon: 0, cotes: 6, etoile: 0, tours: 3, creux: false, grille: true, aimant: false, symetrie: { miroir: "aucun", rotation: 1 } as Symetrie };

// ---------- Rendu ----------

const attrMatrice = (m: Matrice) => `matrix(${m.map((v) => Math.round(v * 1e4) / 1e4).join(" ")})`;

function cheminForme(f: Forme, couleur?: string): string {
  const c = couleur ?? (f.creux ? "black" : "white");
  const style = estTrait(f)
    ? `fill="none" stroke="${c}" stroke-width="${(f as { epaisseur: number }).epaisseur}" stroke-linecap="round" stroke-linejoin="round"`
    : `fill="${c}" fill-rule="evenodd"`;
  return `<path data-id="${f.id}" d="${dLocal(f)}" transform="${attrMatrice(f.m)}" ${style}/>`;
}

/** Taille d’un pixel de l’écran en unités du plan. */
function px(): number {
  return vue.l / Math.max(1, plan.clientWidth);
}

function dessiner(apercu: Forme[] = []) {
  plan.setAttribute("viewBox", `${vue.x} ${vue.y} ${vue.l} ${vue.l}`);
  plan.querySelector("#ed-grille-fond")!.toggleAttribute("hidden", !reglages.grille);
  plan.querySelector("#ed-formes")!.innerHTML = [...formes, ...apercu].map((f) => cheminForme(f)).join("");
  dessinerSelection();
  majBoutons();
}

function formesChoisies(): Forme[] {
  return formes.filter((f) => selection.has(f.id));
}

function dessinerSelection() {
  const g = plan.querySelector("#ed-selection")!;
  const p = px();
  const choisies = formesChoisies();
  let html = "";
  if (outil === "points" && choisies.length === 1 && (choisies[0].genre === "contour" || choisies[0].genre === "trait")) {
    const f = choisies[0];
    html += lignes(f)
      .map((l, a) => {
        const contour = `<path class="ed-contour" d="M${l.map(([x, y]) => `${x} ${y}`).join("L")}${estTrait(f) && !(f.genre === "trait" && f.ferme) ? "" : "Z"}" stroke-width="${p}"/>`;
        const pts = l.map(([x, y], i) => `<circle class="ed-point${pointChoisi?.anneau === a && pointChoisi.i === i ? " choisi" : ""}" data-anneau="${a}" data-i="${i}" cx="${x}" cy="${y}" r="${5 * p}" stroke-width="${1.5 * p}"/>`).join("");
        return contour + pts;
      })
      .join("");
  } else if (choisies.length) {
    for (const f of choisies) html += `<path class="ed-contour" d="${lignes(f).map((l) => `M${l.map(([x, y]) => `${x} ${y}`).join("L")}`).join("")}" stroke-width="${p}"/>`;
    const b = boiteFormes(choisies)!;
    if (outil === "selection") {
      html += `<rect class="ed-boite" x="${b.x}" y="${b.y}" width="${b.l}" height="${b.h}" stroke-width="${p}" stroke-dasharray="${4 * p} ${3 * p}"/>`;
      const coins: [string, number, number][] = [["nw", b.x, b.y], ["ne", b.x + b.l, b.y], ["se", b.x + b.l, b.y + b.h], ["sw", b.x, b.y + b.h]];
      const t = 9 * p;
      html += coins.map(([c, x, y]) => `<rect class="ed-poignee" data-poignee="${c}" x="${x - t / 2}" y="${y - t / 2}" width="${t}" height="${t}" stroke-width="${1.5 * p}"/>`).join("");
      html += `<line class="ed-boite" x1="${b.x + b.l / 2}" y1="${b.y}" x2="${b.x + b.l / 2}" y2="${b.y - 28 * p}" stroke-width="${p}"/><circle class="ed-poignee" data-poignee="rot" cx="${b.x + b.l / 2}" cy="${b.y - 28 * p}" r="${6 * p}" stroke-width="${1.5 * p}"/>`;
    }
  }
  if (ligneEnCours.length) {
    const pts = [...ligneEnCours, ...(survol ? [survol] : [])];
    html += `<path class="ed-guide" d="M${pts.map(([x, y]) => `${x} ${y}`).join("L")}" stroke-width="${1.5 * p}"/>`;
    html += `<circle class="ed-point" cx="${ligneEnCours[0][0]}" cy="${ligneEnCours[0][1]}" r="${6 * p}" stroke-width="${1.5 * p}"/>`;
  }
  g.innerHTML = html;
}

// ---------- État, annulation ----------

function valider(message?: string) {
  hist.pousser(JSON.stringify(formes));
  sale = true;
  dessiner();
  if (message) annoncer(message);
}

function restaurer(etat: string | null) {
  if (etat === null) return;
  formes = JSON.parse(etat) as Forme[];
  selection = new Set([...selection].filter((id) => formes.some((f) => f.id === id)));
  pointChoisi = null;
  sale = true;
  dessiner();
}

function majBoutons() {
  const q = <T extends HTMLElement>(s: string) => section.querySelector<T>(s);
  q<HTMLButtonElement>("#ed-annuler")!.disabled = !hist.peutAnnuler;
  q<HTMLButtonElement>("#ed-retablir")!.disabled = !hist.peutRetablir;
  const n = selection.size;
  section.querySelectorAll<HTMLButtonElement>("[data-sel]").forEach((b) => (b.disabled = !n));
  const une = formesChoisies()[0];
  q<HTMLButtonElement>("#ed-convertir")!.disabled = !(n && une && !(une.genre === "contour" || une.genre === "trait"));
  q<HTMLButtonElement>("#ed-simplifier")!.disabled = !(n === 1 && une && (une.genre === "contour" || une.genre === "trait"));
  q<HTMLButtonElement>("#ed-suppoint")!.disabled = !pointChoisi;
  q<HTMLElement>("#ed-terminer")!.hidden = ligneEnCours.length < 2;
  const etat = q<HTMLElement>("#ed-etat")!;
  etat.textContent = n ? `${n}${NBSP}forme${n > 1 ? "s" : ""} choisie${n > 1 ? "s" : ""}` : `${formes.length}${NBSP}forme${formes.length > 1 ? "s" : ""}`;
}

// ---------- Coordonnées ----------

function versPlan(e: { clientX: number; clientY: number }): Pt {
  const r = plan.getBoundingClientRect();
  return [vue.x + ((e.clientX - r.left) / r.width) * vue.l, vue.y + ((e.clientY - r.top) / r.height) * vue.l];
}

function aimanter([x, y]: Pt): Pt {
  if (!reglages.aimant) return [x, y];
  return [Math.round(x / PAS_GRILLE) * PAS_GRILLE, Math.round(y / PAS_GRILLE) * PAS_GRILLE];
}

function zoomer(facteurZoom: number, [cx, cy]: Pt = [vue.x + vue.l / 2, vue.y + vue.l / 2]) {
  const l = Math.min(TAILLE * 4, Math.max(40, vue.l / facteurZoom));
  vue = { x: cx - ((cx - vue.x) * l) / vue.l, y: cy - ((cy - vue.y) * l) / vue.l, l };
  dessiner();
}

// ---------- Création des formes ----------

function nouvelle(genre: Outil, a: Pt, b: Pt, carre: boolean): Forme | null {
  const base = { id: nouvelId(), creux: reglages.creux };
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  switch (genre) {
    case "ellipse": {
      let rx = Math.abs(dx) / 2, ry = Math.abs(dy) / 2;
      if (carre) rx = ry = Math.max(rx, ry);
      if (rx < 1 && ry < 1) return null;
      const cx = a[0] + Math.sign(dx || 1) * rx, cy = a[1] + Math.sign(dy || 1) * ry;
      return { ...base, genre: "ellipse", rx: Math.max(rx, 1), ry: Math.max(ry, 1), interieur: reglages.interieur / 100, m: translation(cx, cy) };
    }
    case "rectangle": {
      let l = Math.abs(dx), h = Math.abs(dy);
      if (carre) l = h = Math.max(l, h);
      if (l < 2 && h < 2) return null;
      return { ...base, genre: "rectangle", l: Math.max(l, 1), h: Math.max(h, 1), rayon: reglages.rayon, m: translation(a[0] + (Math.sign(dx || 1) * l) / 2, a[1] + (Math.sign(dy || 1) * h) / 2) };
    }
    case "polygone": {
      const r = Math.hypot(dx, dy);
      if (r < 2) return null;
      const angle = carre ? 0 : Math.atan2(dy, dx) + Math.PI / 2;
      return { ...base, genre: "polygone", cotes: reglages.cotes, r, etoile: reglages.etoile / 100, m: multiplier(translation(a[0], a[1]), rotation(angle)) };
    }
    case "spirale": {
      const r = Math.hypot(dx, dy);
      if (r < 4) return null;
      return { ...base, genre: "spirale", tours: reglages.tours, r, epaisseur: reglages.epaisseur, m: multiplier(translation(a[0], a[1]), rotation(Math.atan2(dy, dx))) };
    }
    default:
      return null;
  }
}

function ajouter(f: Forme) {
  const copies = symetriques(f, reglages.symetrie);
  formes.push(...copies);
  selection = new Set(copies.map((c) => c.id));
  valider(copies.length > 1 ? `${copies.length} formes ajoutées par symétrie.` : undefined);
}

let ligneEnCours: Pt[] = [];
let survol: Pt | null = null;

function finirLigne(fermer: boolean) {
  const pts = ligneEnCours;
  ligneEnCours = [];
  survol = null;
  if (pts.length < 2) {
    dessiner();
    return;
  }
  ajouter({ id: nouvelId(), creux: reglages.creux, m: [1, 0, 0, 1, 0, 0], genre: "trait", points: pts, epaisseur: reglages.epaisseur, ferme: fermer });
}

// ---------- Pointeur ----------

type Geste =
  | { t: "dessin"; points: Pt[] }
  | { t: "forme"; depart: Pt }
  | { t: "deplacer"; depart: Pt; avant: Map<string, Matrice> }
  | { t: "echelle"; ancre: Pt; depart: Pt; avant: Map<string, Matrice> }
  | { t: "rotation"; centre: Pt; depart: Pt; avant: Map<string, Matrice> }
  | { t: "point"; id: string; anneau: number; i: number }
  | { t: "vue"; client: Pt; avant: typeof vue }
  | { t: "pincement"; dist: number; centre: Pt; avant: typeof vue };

let geste: Geste | null = null;
const doigts = new Map<number, Pt>();
let espace = false;

function matrices(): Map<string, Matrice> {
  return new Map(formesChoisies().map((f) => [f.id, f.m]));
}

function appliquerA(avant: Map<string, Matrice>, t: Matrice) {
  for (const f of formes) {
    const m = avant.get(f.id);
    if (m) f.m = multiplier(t, m);
  }
  // Mise à jour légère pendant le geste : seulement les attributs des chemins touchés.
  for (const f of formes) if (avant.has(f.id)) plan.querySelector(`#ed-formes [data-id="${f.id}"]`)?.setAttribute("transform", attrMatrice(f.m));
  dessinerSelection();
}

function choisirEn(p: Pt, ajout: boolean): Forme | null {
  const tol = 6 * px();
  for (let i = formes.length - 1; i >= 0; i--) {
    const f = formes[i];
    if (toucher(f, p[0], p[1], tol)) {
      const ids = f.groupe ? formes.filter((g) => g.groupe === f.groupe).map((g) => g.id) : [f.id];
      if (!ajout) selection = new Set();
      ids.forEach((id) => selection.add(id));
      return f;
    }
  }
  return null;
}

function bas(e: PointerEvent) {
  if (e.pointerType === "mouse" && e.button === 2) return;
  plan.setPointerCapture(e.pointerId);
  doigts.set(e.pointerId, [e.clientX, e.clientY]);
  if (doigts.size === 2) {
    // Deux doigts : zoom et déplacement de la vue, le geste en cours est abandonné.
    const [a, b] = [...doigts.values()];
    if (geste?.t === "dessin") dessiner();
    geste = { t: "pincement", dist: Math.hypot(a[0] - b[0], a[1] - b[1]), centre: versPlan({ clientX: (a[0] + b[0]) / 2, clientY: (a[1] + b[1]) / 2 }), avant: { ...vue } };
    return;
  }
  if (e.button === 1 || espace) {
    geste = { t: "vue", client: [e.clientX, e.clientY], avant: { ...vue } };
    return;
  }
  const brut = versPlan(e);
  const p = aimanter(brut);
  const cible = e.target as Element;
  switch (outil) {
    case "selection": {
      const poignee = cible.closest<SVGElement>("[data-poignee]")?.dataset.poignee;
      const b = boiteFormes(formesChoisies());
      if (poignee && b) {
        if (poignee === "rot") geste = { t: "rotation", centre: [b.x + b.l / 2, b.y + b.h / 2], depart: brut, avant: matrices() };
        else {
          const ancre: Pt = [poignee.includes("w") ? b.x + b.l : b.x, poignee.includes("n") ? b.y + b.h : b.y];
          geste = { t: "echelle", ancre, depart: brut, avant: matrices() };
        }
        return;
      }
      const dejaChoisie = formesChoisies().some((f) => toucher(f, brut[0], brut[1], 6 * px()));
      if (!dejaChoisie && !choisirEn(brut, e.shiftKey)) {
        selection = new Set();
        dessiner();
        geste = { t: "vue", client: [e.clientX, e.clientY], avant: { ...vue } };
        return;
      }
      dessiner();
      geste = { t: "deplacer", depart: p, avant: matrices() };
      return;
    }
    case "points": {
      const pt = cible.closest<SVGElement>("[data-anneau]");
      const f = formesChoisies()[0];
      if (pt && f) {
        pointChoisi = { anneau: Number(pt.dataset.anneau), i: Number(pt.dataset.i) };
        geste = { t: "point", id: f.id, ...pointChoisi };
        dessinerSelection();
        majBoutons();
        return;
      }
      pointChoisi = null;
      const g = choisirEn(brut, false);
      if (g && g.groupe) selection = new Set([g.id]);
      if (!g) selection = new Set();
      else if (!(g.genre === "contour" || g.genre === "trait")) annoncer("Cette forme est calculée : « Convertir en points » pour en modifier les points.");
      dessiner();
      if (!g) geste = { t: "vue", client: [e.clientX, e.clientY], avant: { ...vue } };
      return;
    }
    case "trait":
      geste = { t: "dessin", points: [p] };
      return;
    case "ligne": {
      if (ligneEnCours.length >= 3) {
        const [x0, y0] = ligneEnCours[0];
        if (Math.hypot(p[0] - x0, p[1] - y0) < 10 * px()) return finirLigne(true);
      }
      ligneEnCours.push(p);
      dessinerSelection();
      majBoutons();
      return;
    }
    default:
      geste = { t: "forme", depart: p };
  }
}

function mouvement(e: PointerEvent) {
  if (doigts.has(e.pointerId)) doigts.set(e.pointerId, [e.clientX, e.clientY]);
  const brut = versPlan(e);
  const p = aimanter(brut);
  if (!geste) {
    if (ligneEnCours.length) {
      survol = p;
      dessinerSelection();
    }
    return;
  }
  switch (geste.t) {
    case "pincement": {
      if (doigts.size < 2) return;
      const [a, b] = [...doigts.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      const l = Math.min(TAILLE * 4, Math.max(40, (geste.avant.l * geste.dist) / Math.max(d, 1)));
      const r = plan.getBoundingClientRect();
      const mx = ((a[0] + b[0]) / 2 - r.left) / r.width, my = ((a[1] + b[1]) / 2 - r.top) / r.height;
      vue = { x: geste.centre[0] - mx * l, y: geste.centre[1] - my * l, l };
      dessiner();
      return;
    }
    case "vue": {
      const r = plan.getBoundingClientRect();
      const k = geste.avant.l / r.width;
      vue = { ...geste.avant, x: geste.avant.x - (e.clientX - geste.client[0]) * k, y: geste.avant.y - (e.clientY - geste.client[1]) * k };
      plan.setAttribute("viewBox", `${vue.x} ${vue.y} ${vue.l} ${vue.l}`);
      return;
    }
    case "dessin": {
      const [lx, ly] = geste.points[geste.points.length - 1];
      if (Math.hypot(p[0] - lx, p[1] - ly) < 2 * px()) return;
      geste.points.push(p);
      const t: Forme = { id: "apercu", creux: reglages.creux, m: [1, 0, 0, 1, 0, 0], genre: "trait", points: geste.points, epaisseur: reglages.epaisseur, ferme: false };
      dessiner(symetriques(t, reglages.symetrie));
      return;
    }
    case "forme": {
      const f = nouvelle(outil, geste.depart, p, e.shiftKey);
      dessiner(f ? symetriques({ ...f, id: "apercu" }, reglages.symetrie) : []);
      return;
    }
    case "deplacer":
      appliquerA(geste.avant, translation(p[0] - geste.depart[0], p[1] - geste.depart[1]));
      return;
    case "echelle": {
      const [ax, ay] = geste.ancre;
      const d0 = Math.hypot(geste.depart[0] - ax, geste.depart[1] - ay) || 1;
      const s = Math.max(0.02, Math.hypot(brut[0] - ax, brut[1] - ay) / d0);
      appliquerA(geste.avant, echelle(s, s, ax, ay));
      return;
    }
    case "rotation": {
      const [cx, cy] = geste.centre;
      let a = Math.atan2(brut[1] - cy, brut[0] - cx) - Math.atan2(geste.depart[1] - cy, geste.depart[0] - cx);
      if (e.shiftKey) a = Math.round(a / (Math.PI / 12)) * (Math.PI / 12);
      appliquerA(geste.avant, rotation(a, cx, cy));
      return;
    }
    case "point": {
      const f = formes.find((x) => x.id === (geste as { id: string }).id);
      if (!f || !(f.genre === "contour" || f.genre === "trait")) return;
      const local = appliquer(inverse(f.m), p[0], p[1]);
      if (f.genre === "contour") f.anneaux[geste.anneau][geste.i] = local;
      else f.points[geste.i] = local;
      dessiner();
      return;
    }
  }
}

function haut(e: PointerEvent) {
  doigts.delete(e.pointerId);
  const g = geste;
  if (g?.t === "pincement") {
    if (doigts.size === 0) geste = null;
    return;
  }
  geste = null;
  if (!g) return;
  const p = aimanter(versPlan(e));
  switch (g.t) {
    case "dessin": {
      const pts = simplifier(g.points, 0.8 * px());
      if (pts.length < 2) pts.push([pts[0][0] + 0.5, pts[0][1]]); // un point : un rond de l’épaisseur du trait
      ajouter({ id: nouvelId(), creux: reglages.creux, m: [1, 0, 0, 1, 0, 0], genre: "trait", points: pts, epaisseur: reglages.epaisseur, ferme: false });
      return;
    }
    case "forme": {
      const f = nouvelle(outil, g.depart, p, e.shiftKey);
      if (f) ajouter(f);
      else dessiner();
      return;
    }
    case "deplacer":
    case "echelle":
    case "rotation":
    case "point": {
      const bouge = g.t === "point" || [...g.avant].some(([id, m]) => formes.find((f) => f.id === id)?.m.some((v, i) => Math.abs(v - m[i]) > 1e-9));
      if (bouge) valider();
      else dessiner();
      return;
    }
  }
}

function ajouterPointSurSegment(p: Pt) {
  const f = formesChoisies()[0];
  if (!f || !(f.genre === "contour" || f.genre === "trait")) return;
  const l = lignes(f);
  let meilleur = { d: Infinity, a: 0, i: 0 };
  l.forEach((ligne, a) => {
    const fermee = f.genre === "contour" || f.ferme;
    for (let i = 0; i < ligne.length - (fermee ? 0 : 1); i++) {
      const d = distanceSegment(p[0], p[1], ligne[i], ligne[(i + 1) % ligne.length]);
      if (d < meilleur.d) meilleur = { d, a, i };
    }
  });
  if (meilleur.d > 12 * px()) return;
  const local = appliquer(inverse(f.m), p[0], p[1]);
  if (f.genre === "contour") f.anneaux[meilleur.a].splice(meilleur.i + 1, 0, local);
  else f.points.splice(meilleur.i + 1, 0, local);
  pointChoisi = { anneau: meilleur.a, i: meilleur.i + 1 };
  valider("Point ajouté.");
}

function supprimerPoint() {
  const f = formesChoisies()[0];
  if (!pointChoisi || !f) return;
  if (f.genre === "contour") {
    const anneau = f.anneaux[pointChoisi.anneau];
    if (anneau.length <= 3) f.anneaux.splice(pointChoisi.anneau, 1);
    else anneau.splice(pointChoisi.i, 1);
    if (!f.anneaux.length) formes = formes.filter((x) => x.id !== f.id);
  } else if (f.genre === "trait") {
    if (f.points.length <= 2) formes = formes.filter((x) => x.id !== f.id);
    else f.points.splice(pointChoisi.i, 1);
  }
  pointChoisi = null;
  valider("Point supprimé.");
}

// ---------- Actions sur la sélection ----------

function transformerSelection(t: (cx: number, cy: number) => Matrice, message: string) {
  const b = boiteFormes(formesChoisies());
  if (!b) return;
  const m = t(b.x + b.l / 2, b.y + b.h / 2);
  for (const f of formesChoisies()) f.m = multiplier(m, f.m);
  valider(message);
}

function action(nom: string) {
  const choisies = formesChoisies();
  switch (nom) {
    case "annuler":
      return restaurer(hist.annuler());
    case "retablir":
      return restaurer(hist.retablir());
    case "miroirh":
      return transformerSelection((cx, cy) => echelle(-1, 1, cx, cy), "Retourné de gauche à droite.");
    case "miroirv":
      return transformerSelection((cx, cy) => echelle(1, -1, cx, cy), "Retourné de haut en bas.");
    case "dupliquer": {
      const groupes = new Map<string, string>();
      const copies = choisies.map((f) => {
        const c = structuredClone(f);
        c.id = nouvelId();
        if (c.groupe) c.groupe = groupes.get(c.groupe) ?? groupes.set(c.groupe, nouvelId()).get(c.groupe)!;
        c.m = multiplier(translation(20, 20), c.m);
        return c;
      });
      formes.push(...copies);
      selection = new Set(copies.map((c) => c.id));
      return valider("Formes dupliquées.");
    }
    case "supprimer":
      formes = formes.filter((f) => !selection.has(f.id));
      selection = new Set();
      return valider("Formes supprimées.");
    case "avant":
      formes = [...formes.filter((f) => !selection.has(f.id)), ...choisies];
      return valider("Passé devant.");
    case "arriere":
      formes = [...choisies, ...formes.filter((f) => !selection.has(f.id))];
      return valider("Passé derrière.");
    case "convertir":
      formes = formes.map((f) => (selection.has(f.id) ? enPoints(f) : f));
      return valider("Converti en points éditables.");
    case "simplifier": {
      const f = choisies[0];
      if (f?.genre === "contour") f.anneaux = f.anneaux.map((a) => simplifierFerme(a, 1.5 / Math.sqrt(Math.abs(f.m[0] * f.m[3] - f.m[1] * f.m[2]) || 1)));
      else if (f?.genre === "trait") f.points = simplifier(f.points, 1.5);
      return valider("Forme simplifiée.");
    }
    case "suppoint":
      return supprimerPoint();
    case "terminer":
      return finirLigne(false);
    case "zoomplus":
      return zoomer(1.25);
    case "zoommoins":
      return zoomer(0.8);
    case "ajuster":
      vue = { x: -40, y: -40, l: TAILLE + 80 };
      return dessiner();
  }
}

function choisirOutil(o: Outil) {
  if (ligneEnCours.length && o !== "ligne") finirLigne(false);
  outil = o;
  pointChoisi = null;
  section.querySelectorAll<HTMLButtonElement>("[data-outil]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.outil === o)));
  section.querySelector<HTMLElement>(".ed-plan")!.dataset.mode = o;
  afficherReglages();
  dessiner();
}

// ---------- Interface ----------

function curseur(id: string, nom: string, min: number, max: number, pas: number, valeur: number, unite = ""): string {
  return `<label class="ui-field ed-curseur"><span class="ui-label">${nom} <output id="${id}-val">${valeur}${unite}</output></span><input type="range" id="${id}" min="${min}" max="${max}" step="${pas}" value="${valeur}" /></label>`;
}

function afficherReglages() {
  const r = reglages;
  const parOutil: Partial<Record<Outil, string>> = {
    trait: curseur("r-epaisseur", "Épaisseur", 2, 120, 1, r.epaisseur),
    ligne: curseur("r-epaisseur", "Épaisseur", 2, 120, 1, r.epaisseur) + `<p class="ui-note">Un appui par point ; appuyez sur le premier point pour fermer, ou «${NBSP}Terminer${NBSP}».</p>`,
    spirale: curseur("r-epaisseur", "Épaisseur", 2, 120, 1, r.epaisseur) + curseur("r-tours", "Tours", 1, 10, 0.5, r.tours),
    ellipse: curseur("r-interieur", "Anneau : vide intérieur", 0, 90, 5, r.interieur, `${NBSP}%`) + `<p class="ui-note">Maj : cercle parfait.</p>`,
    rectangle: curseur("r-rayon", "Coins arrondis", 0, 200, 5, r.rayon) + `<p class="ui-note">Maj : carré.</p>`,
    polygone: curseur("r-cotes", "Côtés ou branches", 3, 16, 1, r.cotes) + curseur("r-etoile", "Étoile : creux des branches", 0, 90, 5, r.etoile, `${NBSP}%`),
    points: `<p class="ui-note">Glissez un point ; double-cliquez sur un bord pour ajouter un point.</p>`,
    selection: `<p class="ui-note">Glissez pour déplacer ; coins : agrandir ; rond : tourner (Maj : par 15°).</p>`,
  };
  section.querySelector("#ed-reglages")!.innerHTML = parOutil[outil] ?? "";
}

function optionsAires(courant: string): string {
  return [...ORDRE_AIRES, "autre" as const].map((a) => `<option value="${a}"${a === courant ? " selected" : ""}>${esc(AIRES[a].nom)}</option>`).join("");
}

function titre(): string {
  if (origine) return `Éditer «${NBSP}${esc(origine.nom)}${NBSP}»`;
  if (modele) return `Éditer une copie de «${NBSP}${esc(modele.nom)}${NBSP}»`;
  return "Créer un motif";
}

function afficherCadre() {
  const f = fiche;
  section.innerHTML = `
    <a class="ui-btn ui-btn--link retour" href="#/mes-motifs">${icone("retour")}Mes motifs</a>
    <div class="tete-vue"><div><h1 id="t-editeur">${titre()}</h1><p class="ui-note">Dessinez avec des formes ; tout reste sur cet appareil.${modele ? ` Le motif du catalogue n’est pas modifié : vous enregistrez une copie dans Mes motifs.` : ""}</p></div></div>
    <div class="editeur">
      <div class="ed-barre defilant" role="toolbar" aria-label="Outils de dessin">
        ${OUTILS.map((o) => `<button class="ui-btn ui-btn--outline ui-btn--icon" type="button" data-outil="${o.id}" aria-pressed="${o.id === outil}" aria-label="${o.nom} (${o.touche})" title="${o.nom} (${o.touche})">${icone(o.icone)}</button>`).join("")}
        <span class="ed-sep" aria-hidden="true"></span>
        <button class="ui-btn ui-btn--ghost ui-btn--icon" type="button" id="ed-annuler" data-action="annuler" aria-label="Annuler (Ctrl+Z)" title="Annuler (Ctrl+Z)">${icone("annuler")}</button>
        <button class="ui-btn ui-btn--ghost ui-btn--icon" type="button" id="ed-retablir" data-action="retablir" aria-label="Rétablir (Ctrl+Maj+Z)" title="Rétablir (Ctrl+Maj+Z)">${icone("retablir")}</button>
        <button class="ui-btn ui-btn--ghost ui-btn--icon" type="button" data-action="zoommoins" aria-label="Dézoomer" title="Dézoomer">${icone("zoommoins")}</button>
        <button class="ui-btn ui-btn--ghost ui-btn--icon" type="button" data-action="zoomplus" aria-label="Zoomer" title="Zoomer">${icone("zoomplus")}</button>
        <button class="ui-btn ui-btn--ghost ui-btn--icon" type="button" data-action="ajuster" aria-label="Voir tout le plan" title="Voir tout le plan">${icone("pleinecran")}</button>
      </div>
      <div class="ed-zone">
        <svg class="ed-plan" data-mode="${outil}" role="img" aria-label="Plan de travail du motif" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="ed-motif-grille" width="${PAS_GRILLE}" height="${PAS_GRILLE}" patternUnits="userSpaceOnUse"><path d="M${PAS_GRILLE} 0H0V${PAS_GRILLE}" fill="none" class="ed-ligne-grille"/></pattern>
            <mask id="ed-masque" maskUnits="userSpaceOnUse" x="-5000" y="-5000" width="11000" height="11000"><g id="ed-formes"></g></mask>
          </defs>
          <rect class="ed-papier" x="0" y="0" width="${TAILLE}" height="${TAILLE}"/>
          <rect id="ed-grille-fond" x="0" y="0" width="${TAILLE}" height="${TAILLE}" fill="url(#ed-motif-grille)"/>
          <line class="ed-axe" x1="${TAILLE / 2}" y1="0" x2="${TAILLE / 2}" y2="${TAILLE}"/><line class="ed-axe" x1="0" y1="${TAILLE / 2}" x2="${TAILLE}" y2="${TAILLE / 2}"/>
          <rect x="-5000" y="-5000" width="11000" height="11000" class="ed-encre" mask="url(#ed-masque)"/>
          <g id="ed-selection"></g>
        </svg>
        <p class="ui-note ed-etat" id="ed-etat" role="status"></p>
        <button class="ui-btn ui-btn--outline ui-btn--sm" type="button" id="ed-terminer" data-action="terminer" hidden>${icone("coche")}Terminer la ligne</button>
      </div>
      <div class="ed-panneau">
        <div class="ui-card pile ed-bloc">
          <h2 class="ed-titre">Réglages</h2>
          <div class="ed-bascule" role="group" aria-label="Nature des nouvelles formes">
            <button class="puce" type="button" data-creux="false" aria-pressed="${!reglages.creux}">Encre</button>
            <button class="puce" type="button" data-creux="true" aria-pressed="${reglages.creux}">${icone("gomme")}Creux</button>
          </div>
          <div id="ed-reglages" class="pile"></div>
          <label class="ui-field"><span class="ui-label">Symétrie</span><select class="ui-select" id="r-miroir">
            <option value="aucun">Aucune</option><option value="vertical">Miroir gauche-droite</option><option value="horizontal">Miroir haut-bas</option><option value="deux">Les deux miroirs</option>
          </select></label>
          ${curseur("r-rotation", "Répétition autour du centre", 1, 12, 1, reglages.symetrie.rotation, "×")}
          <div class="rangee">
            <button class="puce" type="button" id="r-grille" aria-pressed="${reglages.grille}">${icone("grille")}Grille</button>
            <button class="puce" type="button" id="r-aimant" aria-pressed="${reglages.aimant}">${icone("aimant")}Aimanter</button>
          </div>
        </div>
        <div class="ui-card pile ed-bloc">
          <h2 class="ed-titre">Sélection</h2>
          <div class="ed-actions">
            <button class="ui-btn ui-btn--ghost ui-btn--sm" type="button" data-action="miroirh" data-sel>${icone("miroirh")}Retourner ↔</button>
            <button class="ui-btn ui-btn--ghost ui-btn--sm" type="button" data-action="miroirv" data-sel>${icone("miroirv")}Retourner ↕</button>
            <button class="ui-btn ui-btn--ghost ui-btn--sm" type="button" data-action="dupliquer" data-sel>${icone("copier")}Dupliquer</button>
            <button class="ui-btn ui-btn--ghost ui-btn--sm" type="button" data-action="avant" data-sel>${icone("avant")}Devant</button>
            <button class="ui-btn ui-btn--ghost ui-btn--sm" type="button" data-action="arriere" data-sel>${icone("arriere")}Derrière</button>
            <button class="ui-btn ui-btn--ghost ui-btn--sm" type="button" data-action="basculer-creux" data-sel>${icone("gomme")}Encre ou creux</button>
            <button class="ui-btn ui-btn--ghost ui-btn--sm" type="button" id="ed-convertir" data-action="convertir">${icone("points")}Convertir en points</button>
            <button class="ui-btn ui-btn--ghost ui-btn--sm" type="button" id="ed-simplifier" data-action="simplifier">${icone("ligne")}Simplifier</button>
            <button class="ui-btn ui-btn--ghost ui-btn--sm" type="button" id="ed-suppoint" data-action="suppoint">${icone("croix")}Supprimer le point</button>
            <button class="ui-btn ui-btn--ghost ui-btn--sm" type="button" data-action="supprimer" data-sel>${icone("poubelle")}Supprimer</button>
          </div>
        </div>
        <form class="ui-card pile ed-bloc" id="ed-fiche" novalidate>
          <h2 class="ed-titre">Fiche</h2>
          <label class="ui-field"><span class="ui-label">Nom</span><input class="ui-input" name="nom" required maxlength="80" value="${esc(f.nom)}" /></label>
          <label class="ui-field"><span class="ui-label">Aire</span><select class="ui-select" name="aire">${optionsAires(f.aire)}</select></label>
          <label class="ui-field"><span class="ui-label">Type</span><select class="ui-select" name="type">${Object.entries(TYPES).map(([v, l]) => `<option value="${v}"${v === f.type ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label>
          <fieldset class="ui-field cases"><legend class="ui-label">Supports</legend>${Object.entries(SUPPORTS)
            .map(([v, l]) => `<label class="case"><input type="checkbox" name="supports" value="${v}"${f.supports.includes(v as Support) ? " checked" : ""} />${esc(l)}</label>`)
            .join("")}</fieldset>
          <label class="ui-field"><span class="ui-label">Source</span><input class="ui-input" name="sourceLibre" maxlength="300" value="${esc(f.sourceLibre)}" /></label>
          <label class="ui-field"><span class="ui-label">Note</span><textarea class="ui-textarea" name="note" rows="2" maxlength="2000">${esc(f.note)}</textarea></label>
          <p class="ui-note" id="ed-etat-enreg" role="status"></p>
          <button class="ui-btn" type="submit" id="ed-enregistrer">${icone("enregistrer")}Enregistrer</button>
        </form>
      </div>
    </div>`;
  plan = section.querySelector<SVGSVGElement>(".ed-plan")!;
  (section.querySelector("#r-miroir") as HTMLSelectElement).value = reglages.symetrie.miroir;
  plan.addEventListener("pointerdown", bas);
  plan.addEventListener("pointermove", mouvement);
  plan.addEventListener("pointerup", haut);
  plan.addEventListener("pointercancel", (e) => {
    doigts.delete(e.pointerId);
    geste = null;
    dessiner();
  });
  plan.addEventListener("dblclick", (e) => {
    if (outil === "ligne") finirLigne(false);
    else if (outil === "points") ajouterPointSurSegment(versPlan(e));
  });
  plan.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      zoomer(e.deltaY < 0 ? 1.15 : 1 / 1.15, versPlan(e));
    },
    { passive: false },
  );
  afficherReglages();
  dessiner();
}

function lireFiche(form: HTMLFormElement): Fiche {
  const d = new FormData(form);
  return {
    nom: String(d.get("nom") ?? "").trim(),
    aire: String(d.get("aire")) as AireOuAutre,
    type: String(d.get("type")) as TypeMotif,
    supports: d.getAll("supports").map(String) as Support[],
    sourceLibre: String(d.get("sourceLibre") ?? "").trim(),
    note: String(d.get("note") ?? "").trim(),
  };
}

/** Rend les formes sur une toile, puis vectorise : un chemin pair-impair comme ceux du corpus. */
function tracer(): { d: string; viewBox: string } | null {
  const cote = 1600;
  const toile = document.createElement("canvas");
  toile.width = toile.height = cote;
  const ctx = toile.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, cote, cote);
  const k = cote / TAILLE;
  for (const f of formes) {
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.transform(...f.m);
    const chemin = new Path2D(dLocal(f));
    const c = f.creux ? "#fff" : "#000";
    if (estTrait(f)) {
      ctx.strokeStyle = c;
      ctx.lineWidth = (f as { epaisseur: number }).epaisseur;
      ctx.lineCap = ctx.lineJoin = "round";
      ctx.stroke(chemin);
    } else {
      ctx.fillStyle = c;
      ctx.fill(chemin, "evenodd");
    }
  }
  const px = ctx.getImageData(0, 0, cote, cote).data;
  const masque = new Uint8Array(cote * cote);
  for (let i = 0; i < masque.length; i++) masque[i] = px[i * 4] < 128 ? 1 : 0;
  return vectoriser(masque, cote, cote);
}

function idCopie(source: string): string {
  const prefixe = PREFIXES_PRIVES.find((p) => source.startsWith(p));
  return prefixe ? identifiant(`${prefixe}copie`) : identifiant("perso");
}

async function enregistrer(form: HTMLFormElement) {
  fiche = lireFiche(form);
  const etat = section.querySelector("#ed-etat-enreg")!;
  const champNom = form.elements.namedItem("nom") as HTMLInputElement;
  if (!fiche.nom) {
    champNom.setAttribute("aria-invalid", "true");
    champNom.focus();
    etat.textContent = "Donnez un nom au motif.";
    annoncer(etat.textContent);
    return;
  }
  champNom.removeAttribute("aria-invalid");
  const bouton = section.querySelector<HTMLButtonElement>("#ed-enregistrer")!;
  bouton.disabled = true;
  etat.textContent = "Vectorisation…";
  await new Promise((r) => setTimeout(r, 30));
  try {
    const t = tracer();
    if (!t) {
      etat.textContent = "Le motif est vide : dessinez au moins une forme.";
      annoncer(etat.textContent);
      return;
    }
    const maintenant = new Date().toISOString();
    const m: MonMotif = {
      ...(origine ? structuredClone(origine) : {}),
      id: origine?.id ?? (modele ? idCopie(modele.id) : identifiant("perso")),
      nom: fiche.nom,
      autresNoms: origine?.autresNoms ?? modele?.autresNoms ?? [],
      langue: origine?.langue ?? modele?.langue ?? null,
      aire: fiche.aire,
      ile: origine?.ile ?? modele?.ile ?? null,
      type: fiche.type,
      supports: fiche.supports.length ? fiche.supports : ["autre"],
      ...(modele?.techniques ? { techniques: modele.techniques } : {}),
      dires: origine?.dires ?? [],
      releve: { source: "personnel" },
      objets: origine?.objets ?? [],
      usage: origine?.usage ?? modele?.usage ?? "personnel",
      licenceTrace: "",
      trace: { viewBox: t.viewBox, d: t.d, remplissage: "evenodd" },
      personnel: true,
      sourceLibre: fiche.sourceLibre,
      note: fiche.note,
      cree: origine?.cree ?? maintenant,
      modifie: maintenant,
      edition: { version: 1, formes: structuredClone(formes) },
    };
    delete (m as Partial<MonMotif>).photo;
    await ecrire("mesMotifs", m);
    definirPersonnels(await lister("mesMotifs"));
    sale = false;
    annoncer(`«${NBSP}${m.nom}${NBSP}» enregistré dans Mes motifs.`);
    location.hash = `#/motif/${encodeURIComponent(m.id)}`;
  } finally {
    bouton.disabled = false;
  }
}

// ---------- Événements de la section ----------

let pret = false;
function preparer() {
  section.addEventListener("click", (e) => {
    const el = e.target as Element;
    const o = el.closest<HTMLElement>("[data-outil]");
    if (o) return choisirOutil(o.dataset.outil as Outil);
    const a = el.closest<HTMLElement>("[data-action]");
    if (a) {
      if (a.dataset.action === "basculer-creux") {
        const tous = formesChoisies().every((f) => f.creux);
        formesChoisies().forEach((f) => (f.creux = !tous));
        return valider(tous ? "Formes passées en encre." : "Formes passées en creux.");
      }
      return action(a.dataset.action!);
    }
    const c = el.closest<HTMLElement>("[data-creux]");
    if (c) {
      reglages.creux = c.dataset.creux === "true";
      section.querySelectorAll("[data-creux]").forEach((b) => b.setAttribute("aria-pressed", String((b as HTMLElement).dataset.creux === String(reglages.creux))));
      return;
    }
    if (el.closest("#r-grille")) {
      reglages.grille = !reglages.grille;
      el.closest("#r-grille")!.setAttribute("aria-pressed", String(reglages.grille));
      return dessiner();
    }
    if (el.closest("#r-aimant")) {
      reglages.aimant = !reglages.aimant;
      el.closest("#r-aimant")!.setAttribute("aria-pressed", String(reglages.aimant));
    }
  });
  section.addEventListener("input", (e) => {
    const c = e.target as HTMLInputElement;
    const v = Number(c.value);
    const cles: Record<string, keyof typeof reglages> = { "r-epaisseur": "epaisseur", "r-interieur": "interieur", "r-rayon": "rayon", "r-cotes": "cotes", "r-etoile": "etoile", "r-tours": "tours" };
    if (cles[c.id]) (reglages as Record<string, unknown>)[cles[c.id]] = v;
    else if (c.id === "r-rotation") reglages.symetrie = { ...reglages.symetrie, rotation: v };
    else if (c.id === "r-miroir") reglages.symetrie = { ...reglages.symetrie, miroir: c.value as Symetrie["miroir"] };
    else if (c.closest("#ed-fiche")) sale = true;
    const sortie = section.querySelector(`#${c.id}-val`);
    if (sortie) sortie.textContent = `${v}${c.id === "r-interieur" || c.id === "r-etoile" ? `${NBSP}%` : c.id === "r-rotation" ? "×" : ""}`;
  });
  section.addEventListener("submit", (e) => {
    e.preventDefault();
    void enregistrer(e.target as HTMLFormElement);
  });
  document.addEventListener("keydown", clavier);
  document.addEventListener("keyup", (e) => {
    if (e.code === "Space") espace = false;
  });
  // Changements non enregistrés : confirmation avant de suivre un lien de l’appli.
  document.addEventListener(
    "click",
    async (e) => {
      if (section.hidden || !sale) return;
      const lien = (e.target as Element).closest<HTMLAnchorElement>("a[href^='#']");
      if (!lien || lien.closest(".editeur")) return;
      e.preventDefault();
      e.stopPropagation();
      if (await confirmer("Quitter sans enregistrer ?", "Les changements de ce motif seront perdus.", "Quitter", true)) {
        sale = false;
        location.hash = lien.getAttribute("href")!;
      }
    },
    true,
  );
  addEventListener("beforeunload", (e) => {
    if (!section.hidden && sale) e.preventDefault();
  });
  pret = true;
}

function clavier(e: KeyboardEvent) {
  if (section.hidden) return;
  const cible = e.target as HTMLElement;
  if (cible.closest("input, textarea, select, [contenteditable]") || document.querySelector("dialog[open]")) return;
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.key.toLowerCase() === "z") {
    e.preventDefault();
    return action(e.shiftKey ? "retablir" : "annuler");
  }
  if (mod && e.key.toLowerCase() === "y") {
    e.preventDefault();
    return action("retablir");
  }
  if (mod && e.key.toLowerCase() === "d") {
    e.preventDefault();
    return action("dupliquer");
  }
  if (mod) return;
  if (e.code === "Space" && !cible.closest("button")) {
    espace = true;
    e.preventDefault();
    return;
  }
  const o = OUTILS.find((x) => x.touche === e.key.toUpperCase());
  if (o) return choisirOutil(o.id);
  if (e.key === "Delete" || e.key === "Backspace") {
    e.preventDefault();
    return pointChoisi ? supprimerPoint() : selection.size ? action("supprimer") : undefined;
  }
  if (e.key === "Escape") {
    if (ligneEnCours.length) {
      ligneEnCours = [];
      survol = null;
    } else {
      selection = new Set();
      pointChoisi = null;
    }
    return dessiner();
  }
  if (e.key === "Enter" && ligneEnCours.length) return finirLigne(false);
  const fleches: Record<string, Pt> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  if (fleches[e.key] && selection.size) {
    e.preventDefault();
    const pas = e.shiftKey ? 10 : 1;
    const [dx, dy] = fleches[e.key];
    for (const f of formesChoisies()) f.m = multiplier(translation(dx * pas, dy * pas), f.m);
    valider();
  }
}

export const vueEditeur: Vue = {
  async afficher(s, params) {
    section = s;
    if (!pret) preparer();
    definirPersonnels(await lister("mesMotifs").catch(() => []));
    const m = params[0] ? motif(params[0]) : undefined;
    origine = m?.personnel ? (m as MonMotif) : null;
    modele = m && !m.personnel ? m : null;
    if (params[0] && !m) {
      section.innerHTML = `<a class="ui-btn ui-btn--link retour" href="#/mes-motifs">${icone("retour")}Mes motifs</a><h1 id="t-editeur">Motif introuvable</h1>`;
      return;
    }
    const enregistree = origine ? lireEdition(origine.edition) : null;
    formes = enregistree ? structuredClone(enregistree.formes) : m ? contoursDeTrace(m.trace) : [];
    hist = new Historique(JSON.stringify(formes));
    selection = new Set();
    pointChoisi = null;
    ligneEnCours = [];
    sale = false;
    vue = { x: -40, y: -40, l: TAILLE + 80 };
    outil = m ? "selection" : "trait";
    fiche = origine
      ? { nom: origine.nom, aire: origine.aire, type: origine.type, supports: [...origine.supports], sourceLibre: origine.sourceLibre, note: origine.note }
      : modele
        ? {
            nom: modele.nom,
            aire: modele.aire,
            type: modele.type,
            supports: [...modele.supports],
            sourceLibre: `D’après «${NBSP}${modele.nom}${NBSP}» (${referenceReleve(modele)})`,
            note: "",
          }
        : { nom: "", aire: "autre", type: "geometrique", supports: ["bois"], sourceLibre: "Dessin personnel", note: "" };
    afficherCadre();
    choisirOutil(outil);
    if (m && !enregistree) annoncer(`${formes.length}${NBSP}forme${formes.length > 1 ? "s" : ""} reprise${formes.length > 1 ? "s" : ""} du tracé.`);
  },
  quitter() {
    geste = null;
    doigts.clear();
  },
};
