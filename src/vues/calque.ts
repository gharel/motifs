// Calque à l’écran (spec 008) : motif, frise ou développé à l’échelle 1 selon le calibrage, plein écran.

import { pxParMm } from "../coeur/divers";
import { motif } from "../corpus";
import { dessinFrise, dessinMotif, enrouler, svgDessin, type Dessin } from "../dessin";
import { friseCourante } from "../etat-atelier";
import { esc, icone, lireNombre, mm, NBSP } from "../outils";
import { ecrireReglage, reglage } from "../stockage";
import { enroulementCourant } from "./atelier";
import { calibrage } from "./reglages";
import type { Vue } from "./vue";
import { dessinGabaritTatouage, tatouageCourant } from "../tatouage";
import { motifsDe } from "../coeur/tatouage";

let section: HTMLElement;
let racine: HTMLElement | null = null;
let verrou: WakeLockSentinel | null = null;
let dessin: Dessin | null = null;
let ppm = 1;
let pos = { x: 0, y: 0 };
let rot = 0;
let verrouille = false;
let retour = "#/atelier";

async function garderAllume(etat: HTMLElement) {
  if (!("wakeLock" in navigator)) {
    etat.textContent = "Ce navigateur ne peut pas garder l’écran allumé : touchez-le de temps en temps.";
    return;
  }
  try {
    verrou = await navigator.wakeLock.request("screen");
    etat.textContent = "Écran maintenu allumé";
    verrou.addEventListener("release", () => {
      if (racine) etat.textContent = "Écran non maintenu (revenez sur la page pour le rallumer)";
    });
  } catch {
    etat.textContent = "L’écran n’a pas pu être maintenu allumé (mode économie d’énergie ?)";
  }
}

function surVisibilite() {
  const etat = racine?.querySelector<HTMLElement>("#etat-veille");
  if (document.visibilityState === "visible" && racine && etat) void garderAllume(etat);
}

function placer() {
  if (!racine || !dessin) return;
  const svg = racine.querySelector<SVGSVGElement>("svg.dessin")!;
  svg.style.transform = `translate(${pos.x}px, ${pos.y}px) rotate(${rot * 90}deg)`;
  // Partie visible, en millimètres du dessin, pour le repère de la vue d’ensemble.
  const L = dessin.largeur * ppm, H = dessin.hauteur * ppm;
  const cx = L / 2, cy = H / 2, a = (-rot * Math.PI) / 2;
  const coins = [
    [0, 0],
    [innerWidth, 0],
    [0, innerHeight],
    [innerWidth, innerHeight],
  ].map(([sx, sy]) => {
    const qx = sx - pos.x - cx, qy = sy - pos.y - cy;
    return [(Math.cos(a) * qx - Math.sin(a) * qy + cx) / ppm, (Math.sin(a) * qx + Math.cos(a) * qy + cy) / ppm];
  });
  const xs = coins.map((c) => c[0]), ys = coins.map((c) => c[1]);
  const x0 = Math.max(0, Math.min(...xs)), x1 = Math.min(dessin.largeur, Math.max(...xs));
  const y0 = Math.max(0, Math.min(...ys)), y1 = Math.min(dessin.hauteur, Math.max(...ys));
  const r = racine.querySelector<SVGRectElement>("#visible")!;
  r.setAttribute("x", String(x0));
  r.setAttribute("y", String(y0));
  r.setAttribute("width", String(Math.max(0, x1 - x0)));
  r.setAttribute("height", String(Math.max(0, y1 - y0)));
}

function centrer() {
  if (!dessin) return;
  pos = { x: (innerWidth - dessin.largeur * ppm) / 2, y: (innerHeight - dessin.hauteur * ppm) / 2 };
  placer();
}

function fermer() {
  void verrou?.release().catch(() => {});
  verrou = null;
  document.removeEventListener("visibilitychange", surVisibilite);
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  racine?.remove();
  racine = null;
}

function definirVerrou(v: boolean) {
  verrouille = v;
  racine?.classList.toggle("verrouille", v);
  const b = racine?.querySelector<HTMLElement>(".deverrouiller");
  if (b) {
    b.innerHTML = v ? `${icone("cadenas")}Maintenir pour déverrouiller` : `${icone("cadenas")}Verrouiller`;
    b.setAttribute("aria-label", v ? "Maintenir appuyé pour déverrouiller" : "Verrouiller contre les touches involontaires");
  }
}

function ouvrir(titre: string, sousTitre: string) {
  const d = dessin!;
  fermer();
  racine = document.createElement("div");
  racine.className = "calque";
  racine.setAttribute("role", "dialog");
  racine.setAttribute("aria-modal", "true");
  racine.setAttribute("aria-label", `Calque : ${titre}`);
  const L = d.largeur * ppm, H = d.hauteur * ppm;
  racine.innerHTML = `
    ${svgDessin(d).replace(/^<svg /, `<svg class="dessin" width="${L}" height="${H}" aria-label="${esc(titre)} à la taille réelle" role="img" `)}
    <div class="etat">
      <div><strong>${esc(titre)}</strong><br>${esc(sousTitre)}<br><span id="etat-veille">…</span></div>
      <div>${svgDessin(d, { attributs: 'class="vue-ensemble" aria-hidden="true"' }).replace(/<\/svg>$/, `<rect id="visible" fill="rgba(30,90,200,0.15)" stroke="#1e5ac8" stroke-width="${Math.max(d.largeur, d.hauteur) / 80}"/></svg>`)}</div>
    </div>
    <div class="barre">
      <button class="ui-btn ui-btn--outline" type="button" data-action="fermer">${icone("croix")}Fermer</button>
      <button class="ui-btn ui-btn--outline" type="button" data-action="tourner">${icone("tourner")}Tourner de 90°</button>
      <button class="ui-btn ui-btn--outline" type="button" data-action="centrer">Recentrer</button>
      ${document.fullscreenEnabled ? `<button class="ui-btn ui-btn--outline" type="button" data-action="plein">${icone("pleinecran")}Plein écran</button>` : ""}
      <button class="ui-btn ui-btn--outline deverrouiller" type="button" data-action="verrou"></button>
    </div>`;
  document.body.append(racine);
  definirVerrou(false);
  centrer();
  void garderAllume(racine.querySelector("#etat-veille")!);
  document.addEventListener("visibilitychange", surVisibilite);
  racine.querySelector<HTMLElement>("[data-action=fermer]")!.focus();

  // Déplacement au doigt ou à la souris (sauf verrouillé).
  let depart: { x: number; y: number; px: number; py: number } | null = null;
  racine.addEventListener("pointerdown", (e) => {
    if (verrouille || (e.target as Element).closest(".barre")) return;
    depart = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y };
    racine!.setPointerCapture(e.pointerId);
  });
  racine.addEventListener("pointermove", (e) => {
    if (!depart) return;
    pos = { x: depart.px + e.clientX - depart.x, y: depart.py + e.clientY - depart.y };
    placer();
  });
  const finGlisser = () => (depart = null);
  racine.addEventListener("pointerup", finGlisser);
  racine.addEventListener("pointercancel", finGlisser);

  // Appui long pour déverrouiller.
  let minuterie = 0;
  const bouton = racine.querySelector<HTMLElement>(".deverrouiller")!;
  bouton.addEventListener("pointerdown", () => {
    if (!verrouille) return;
    minuterie = window.setTimeout(() => definirVerrou(false), 900);
  });
  for (const ev of ["pointerup", "pointerleave", "pointercancel"]) bouton.addEventListener(ev, () => clearTimeout(minuterie));

  racine.addEventListener("click", (e) => {
    const action = (e.target as Element).closest<HTMLElement>("[data-action]")?.dataset.action;
    if (!action) return;
    if (action === "verrou") {
      if (!verrouille) definirVerrou(true);
      return;
    }
    if (verrouille) return;
    if (action === "fermer") {
      fermer();
      location.hash = retour;
    } else if (action === "tourner") {
      rot = (rot + 1) % 4;
      placer();
    } else if (action === "centrer") centrer();
    else if (action === "plein") void racine!.requestFullscreen?.().catch(() => {});
  });
  racine.addEventListener("keydown", (e) => {
    if (verrouille) return;
    const pas = e.shiftKey ? 50 : 10;
    if (e.key === "Escape") {
      fermer();
      location.hash = retour;
    } else if (e.key === "ArrowLeft") pos.x += pas;
    else if (e.key === "ArrowRight") pos.x -= pas;
    else if (e.key === "ArrowUp") pos.y += pas;
    else if (e.key === "ArrowDown") pos.y -= pas;
    else return;
    e.preventDefault();
    placer();
  });
}

function pageAvant(titre: string, sousTitre: string, motifId: string | null) {
  const c = calibrage();
  const hauteurMotif = reglage<number>("calque-hauteur", 100);
  section.innerHTML = `
    <a class="ui-btn ui-btn--link retour" href="${retour}">${icone("retour")}${motifId ? "Fiche du motif" : "Atelier"}</a>
    <div class="tete-vue"><div><h1 id="t-calque">Calque</h1><p class="ui-note">Posez une feuille fine sur l’écran et décalquez : le dessin s’affiche à la taille réelle.</p></div></div>
    <div class="ui-card champs" style="max-width:560px">
      <p><strong>${esc(titre)}</strong> · ${esc(sousTitre)}</p>
      ${
        c
          ? `<p class="ui-note">Écran calibré : ${pxParMm(c.largeurPx).toLocaleString("fr-FR", { maximumFractionDigits: 2 })} points par millimètre.</p>`
          : `<div class="ui-alert" role="note">${icone("info")}<div class="ui-alert__title">Calibrez d’abord l’écran</div><div class="ui-alert__description">Sans calibrage, la taille affichée n’est pas la taille réelle. Il suffit d’une carte bancaire, une seule fois par appareil.</div></div>`
      }
      ${motifId ? `<label class="ui-field"><span class="ui-label">Hauteur du motif</span><span class="unite"><input class="ui-input" id="hauteur-calque" type="number" inputmode="decimal" min="10" max="2000" step="1" value="${hauteurMotif}" /><span>mm</span></span></label>` : ""}
      <p class="ui-note">Dans le calque : glissez pour déplacer, tournez par quarts de tour, verrouillez contre les touches involontaires (appui long pour déverrouiller).</p>
      <div class="rangee">
        ${c ? `<button class="ui-btn" type="button" id="ouvrir-calque">${icone("couches")}Ouvrir le calque</button>` : `<button class="ui-btn" type="button" id="calibrer-calque">Calibrer l’écran</button>`}
      </div>
    </div>`;
}

export const vueCalque: Vue = {
  async afficher(s, params) {
    section = s;
    const type = params[0] === "motif" ? "motif" : params[0] === "developpe" ? "developpe" : params[0] === "tatouage" ? "tatouage" : "frise";
    const id = type === "motif" ? (params[1] ?? "") : null;
    let titre = "", sousTitre = "";
    retour = id ? `#/motif/${encodeURIComponent(id)}` : "#/atelier";
    const construire = (): Dessin | null => {
      if (id) {
        const m = motif(id);
        if (!m) return null;
        titre = m.nom;
        const hm = reglage<number>("calque-hauteur", 100);
        const d = dessinMotif(m, hm);
        sousTitre = `${mm(d.largeur, 0)}${NBSP}×${NBSP}${mm(d.hauteur, 0)}`;
        return d;
      }
      if (type === "tatouage") {
        const t = tatouageCourant();
        if (!motifsDe(t).length) return null;
        const d = dessinGabaritTatouage(t, t.nom);
        titre = d.titre;
        sousTitre = `${mm(d.largeur, 0)}${NBSP}×${NBSP}${mm(d.hauteur, 0)}`;
        return d;
      }
      const f = friseCourante();
      if (!f.sequence.length) return null;
      if (type === "developpe") {
        const r = enrouler(f, enroulementCourant());
        if (!r) return null;
        titre = r.dessin.titre;
        sousTitre = `${mm(r.dessin.largeur, 0)}${NBSP}×${NBSP}${mm(r.dessin.hauteur, 0)}`;
        return r.dessin;
      }
      const d = dessinFrise(f);
      titre = f.nom || "Frise";
      sousTitre = `${mm(d.largeur, 0)}${NBSP}×${NBSP}${mm(d.hauteur, 0)}`;
      return d;
    };
    dessin = construire();
    if (!dessin) {
      section.innerHTML = `<h1 id="t-calque">Calque</h1><div class="vide" style="margin-top:16px"><p>Rien à afficher : choisissez un motif dans le catalogue, ou composez une frise dans l’atelier.</p><a class="ui-btn ui-btn--outline ui-btn--sm" href="#/catalogue">Catalogue</a></div>`;
      return;
    }
    pageAvant(titre, sousTitre, id);
    section.onclick = async (e) => {
      const b = (e.target as Element).closest("button");
      if (b?.id === "calibrer-calque") {
        sessionStorage.setItem("motifs:apres-calibrage", location.hash);
        location.hash = "#/reglages";
      } else if (b?.id === "ouvrir-calque") {
        const c = calibrage();
        if (!c) return;
        ppm = pxParMm(c.largeurPx);
        rot = 0;
        dessin = construire();
        if (dessin) ouvrir(titre, sousTitre);
      }
    };
    section.onchange = (e) => {
      const c = e.target as HTMLInputElement;
      if (c.id !== "hauteur-calque") return;
      ecrireReglage("calque-hauteur", lireNombre(c, 100, 10, 2000));
      dessin = construire();
      section.querySelector("p strong")!.parentElement!.innerHTML = `<strong>${esc(titre)}</strong> · ${esc(sousTitre)}`;
    };
  },
  quitter() {
    fermer();
  },
};
