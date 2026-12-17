// Catalogue (spec 002) : recherche, filtres combinables, carte des aires, grille de cartes.

import { AIRES, ileDistincte, MATIERES, motif, ORDRE_AIRES, REGIONS, SUPPORTS, svgMotif, TECHNIQUES, tous, traduction, TYPES } from "../corpus";
import { nomEntree, regrouper, trier, triCatalogue, type TriCatalogue } from "../coeur/entrees";
import { filtrer, filtresActifs, FILTRES_VIDES, type Filtres } from "../coeur/recherche";
import { retenirListeMotifs } from "../navigation";
import { ecrireReglage, reglage } from "../stockage";
import { esc, FINE, icone, NBSP, pluriel } from "../outils";
import { remplirParLots } from "./lots";
import type { Motif, Technique } from "../types";
import type { Vue } from "./vue";
import { ZONES } from "./carte-aires";
import { friseDeco } from "./frise-deco";

let filtres: Filtres = { ...FILTRES_VIDES };
/** Ordre de la liste : celui du corpus, ou par numéro. Gardé dans l’adresse comme les filtres, mais ce n’est pas un filtre. */
let tri: TriCatalogue = "defaut";
let section: HTMLElement;

/** Carte des aires (specs 021 et 023) : contours réels, îles grossies, une zone ovale par aire du corpus, noms posés en mer. */
function carteAires(): string {
  const zones = ORDRE_AIRES.filter((a) => ZONES[a]).map((a) => {
    const z = ZONES[a];
    const [x, y, ancre] = z.etiquette;
    const lignes = z.lignes.map((t, i) => `<tspan x="${x}"${i ? ' dy="13"' : ""}>${esc(t)}</tspan>`).join("");
    const trait = z.trait ? `<line class="trait" x1="${z.trait[0]}" y1="${z.trait[1]}" x2="${z.trait[2]}" y2="${z.trait[3]}"/>` : "";
    return `<g data-zone="${a}" role="button" tabindex="0"><title>${esc(AIRES[a].nom)}</title>${z.ovale}${z.iles}${trait}<text x="${x}" y="${y}"${ancre !== "start" ? ` text-anchor="${ancre}"` : ""}>${lignes}</text></g>`;
  });
  // Cadre : les aires présentes seulement, avec une marge (une carte de quatre aires n’a pas à montrer Hawaï).
  const boites = ORDRE_AIRES.filter((a) => ZONES[a]).map((a) => ZONES[a].boite);
  const x0 = Math.min(...boites.map((b) => b[0])) - 8;
  const y0 = Math.min(...boites.map((b) => b[1])) - 8;
  const x1 = Math.max(...boites.map((b) => b[2])) + 8;
  const y1 = Math.max(...boites.map((b) => b[3])) + 8;
  const [l, h] = [Math.round(x1 - x0), Math.round(y1 - y0)];
  return `<svg viewBox="${Math.round(x0)} ${Math.round(y0)} ${l} ${h}" role="group" aria-label="Carte du Pacifique : touchez une aire pour filtrer">
  <rect class="ocean" x="${Math.round(x0)}" y="${Math.round(y0)}" width="${l}" height="${h}" rx="10"/>${zones.join("")}</svg>`;
}

function options(valeurs: [string, string][], courant: string, tous: string): string {
  return `<option value="">${esc(tous)}</option>${valeurs.map(([v, l]) => `<option value="${esc(v)}"${v === courant ? " selected" : ""}>${esc(l)}</option>`).join("")}`;
}

/** Carte d’un motif ; avec plusieurs variantes (spec 028), on les fait défiler en glissant sur la vignette (flèches seulement sur la fiche). */
export function carte(m: Motif, variantes: readonly Motif[] = [m]): string {
  const trad = traduction(m) ?? (m.personnel ? (m.autresNoms[0] ?? null) : null);
  const aire = AIRES[m.aire];
  const n = variantes.length;
  const nom = n > 1 ? nomEntree(m.nom) : m.nom;
  const lien = `#/motif/${encodeURIComponent(m.id)}`;
  const badge = m.personnel ? '<span class="ui-badge">Mon motif</span>' : "";
  const texte = `<span class="nom">${esc(nom)}</span>${trad ? `<span class="trad">${esc(trad)}</span>` : ""}${n > 1 ? `<span class="variantes" data-compteur>1${NBSP}/${NBSP}${n} variantes</span>` : ""}
    <span class="aire"><span class="pastille-aire" style="background:${aire.couleur}"></span>${esc(aire.nom)}${ileDistincte(m) ? ` · ${esc(ileDistincte(m)!)}` : ""}</span>`;
  if (n < 2)
    return `<a class="carte-motif" href="${lien}" style="--aire:${aire.couleur}">
    <div class="vignette">${svgMotif(m, 'aria-hidden="true"', "photo")}${badge}</div>
    <div class="texte">${texte}</div>
  </a>`;
  const ids = trier(variantes, "livre").map((v) => v.id);
  return `<div class="carte-motif carte-variantes" style="--aire:${aire.couleur}" data-variantes="${esc(ids.join(" "))}" data-rang="${Math.max(0, ids.indexOf(m.id))}">
    <div class="vignette"><a class="lien-vignette" href="${lien}" tabindex="-1" aria-hidden="true" draggable="false">${svgMotif(m, 'aria-hidden="true"', "photo")}</a>${badge}</div>
    <a class="texte lien-texte" href="${lien}">${texte}</a>
  </div>`;
}

/** Fait défiler les variantes des cartes de `racine` par glissement horizontal sur la vignette. */
export function gererVariantes(racine: HTMLElement): void {
  const changer = (c: HTMLElement, pas: number) => {
    const ids = (c.dataset.variantes ?? "").split(" ");
    const rang = (Number(c.dataset.rang) + pas + ids.length) % ids.length;
    const v = motif(ids[rang]);
    if (!v) return;
    c.dataset.rang = String(rang);
    c.querySelector(".lien-vignette")!.innerHTML = svgMotif(v, 'aria-hidden="true"', "photo");
    const lien = `#/motif/${encodeURIComponent(v.id)}`;
    c.querySelectorAll<HTMLAnchorElement>("a").forEach((a) => (a.href = lien));
    c.querySelector("[data-compteur]")!.textContent = `${rang + 1}${NBSP}/${NBSP}${ids.length} variantes`;
  };
  // Sur la vignette : glisser change de variante, toucher ouvre la fiche (géré ici, le clic natif est neutralisé :
  // certains navigateurs n’en émettent pas après un glissement).
  let depart: { x: number; y: number; t: number; carte: HTMLElement } | null = null;
  racine.addEventListener("pointerdown", (e) => {
    const v = (e.target as Element).closest<HTMLElement>(".carte-variantes .vignette");
    depart = v && !(e.target as Element).closest("button") && e.isPrimary ? { x: e.clientX, y: e.clientY, t: e.timeStamp, carte: v.parentElement! } : null;
  });
  racine.addEventListener("pointerup", (e) => {
    if (!depart) return;
    const dx = e.clientX - depart.x;
    const dy = e.clientY - depart.y;
    if (Math.abs(dx) > 40 && Math.abs(dy) < 40) changer(depart.carte, dx < 0 ? 1 : -1);
    else if (Math.abs(dx) < 10 && Math.abs(dy) < 10 && e.timeStamp - depart.t < 600 && e.button <= 0)
      location.hash = depart.carte.querySelector<HTMLAnchorElement>(".lien-vignette")!.getAttribute("href")!;
    depart = null;
  });
  racine.addEventListener("pointercancel", () => (depart = null));
  racine.addEventListener(
    "click",
    (e) => {
      if ((e.target as Element).closest(".lien-vignette")) e.preventDefault();
    },
    true,
  );
}

/** Vignettes compactes (spec 028) : un réglage de l’appareil, commun au catalogue et à Mes motifs. */
export function compact(): boolean {
  // Pas encore choisi : compactes sur téléphone (écran de moins de 640 px), grandes ailleurs.
  return reglage<boolean | null>("vignettes-compactes", null) ?? matchMedia("(max-width: 639px)").matches;
}
export function boutonCompact(): string {
  const c = compact();
  return `<button class="ui-btn ui-btn--ghost ui-btn--sm bascule-compact" type="button" data-compact>${icone(c ? "image" : "catalogue")}${c ? "Grandes vignettes" : "Vignettes compactes"}</button>`;
}
/** Bascule le réglage et la grille de `racine` ; rend la nouvelle valeur. */
export function basculerCompact(racine: Element): boolean {
  const c = !compact();
  ecrireReglage("vignettes-compactes", c);
  racine.querySelector(".grille")?.classList.toggle("compacte", c);
  const b = racine.querySelector<HTMLElement>("[data-compact]");
  if (b) b.outerHTML = boutonCompact();
  return c;
}

function ecrireAdresse() {
  const p = new URLSearchParams();
  if (filtres.texte) p.set("q", filtres.texte);
  for (const cle of ["technique", "aire", "ile", "type", "support", "langue", "bibliotheque"] as const) if (filtres[cle]) p.set(cle, filtres[cle]);
  if (tri !== "defaut") p.set("tri", tri);
  const requete = p.toString();
  history.replaceState(null, "", `#/catalogue${requete ? `?${requete}` : ""}`);
}

function dessiner(focusSur?: string) {
  const motifs = tous();
  const resultats = tri === "num" ? trier(filtrer(motifs, filtres), "num") : filtrer(motifs, filtres);
  const baseIles = filtrer(motifs, { ...filtres, ile: "", texte: "" });
  const iles = [...new Set(baseIles.map(ileDistincte).filter((x): x is string => !!x))].sort((a, b) => a.localeCompare(b, "fr"));
  const parAire = (a: string) => filtrer(motifs, { ...filtres, aire: a, ile: "" }).length;
  const aMesMotifs = motifs.some((m) => m.personnel);
  const n = filtresActifs(filtres);
  const techniques = (Object.keys(TECHNIQUES) as Technique[]).filter((t) => motifs.some((m) => m.techniques?.includes(t)));
  const matieres = MATIERES.filter((s) => motifs.some((m) => m.supports.includes(s)));

  section.querySelector(".zone-filtres")!.innerHTML = `
    <div class="rangee barre-filtres">
      <label class="recherche"><span class="sr-only">Rechercher un motif</span>${icone("recherche")}
        <input class="ui-input" type="search" id="recherche" placeholder="Nom, traduction, île${FINE}: crabe, poii…" value="${esc(filtres.texte)}" autocomplete="off" enterkeyhint="search" /></label>
      <div class="defilant selecteurs"><select class="ui-select" id="f-aire" aria-label="Aire culturelle">
        <option value="">Toutes les aires</option>${REGIONS.map((r) => {
          const aires = r.aires.filter((a) => ORDRE_AIRES.includes(a));
          return aires.length ? `<optgroup label="${esc(r.nom)}">${aires.map((a) => `<option value="${a}"${filtres.aire === a ? " selected" : ""}>${esc(AIRES[a].nom)} (${parAire(a)})</option>`).join("")}</optgroup>` : "";
        }).join("")}</select>
      <select class="ui-select" id="f-technique" aria-label="Technique">${options(techniques.map((t) => [t, TECHNIQUES[t]]), filtres.technique, "Toutes les techniques")}</select>
      <select class="ui-select" id="f-type" aria-label="Sujet">${options(Object.entries(TYPES), filtres.type, "Tous les sujets")}</select>
      <select class="ui-select" id="f-ile" aria-label="Île">${options(iles.map((i) => [i, i]), filtres.ile, "Toutes les îles")}</select>
      <select class="ui-select" id="f-support" aria-label="Matière">${options(matieres.map((s) => [s, SUPPORTS[s]]), filtres.support, "Toutes les matières")}</select>
      <select class="ui-select" id="f-tri" aria-label="Tri">${options([["num", "N° croissant"]], tri, "Ordre du catalogue")}</select>
      ${aMesMotifs ? `<select class="ui-select" id="f-bibliotheque" aria-label="Bibliothèque">${options([["publique", "Bibliothèque publique"], ["mienne", "Mes motifs"]], filtres.bibliotheque, "Toutes les bibliothèques")}</select>` : ""}</div>
    </div>
    ${(filtres.aire && filtres.aire in AIRES) || filtres.langue ? `<div class="rangee aire-active">${filtres.aire && filtres.aire in AIRES ? `<button class="puce puce-retirer" type="button" id="retirer-aire" aria-label="Retirer le filtre ${esc(AIRES[filtres.aire as keyof typeof AIRES].nom)}" style="--aire:${AIRES[filtres.aire as keyof typeof AIRES].couleur}"><span class="pastille-aire"></span>${esc(AIRES[filtres.aire as keyof typeof AIRES].nom)}${icone("croix")}</button>` : ""}${filtres.langue ? `<button class="puce puce-retirer" type="button" id="retirer-langue" aria-label="Retirer le filtre Nom ${esc(filtres.langue)}">Nom ${esc(filtres.langue)}${icone("croix")}</button>` : ""}</div>` : ""}    </div>`;

  const entrees = regrouper(resultats);
  const total = entrees.length === resultats.length ? pluriel(resultats.length, "motif") : `${pluriel(entrees.length, "entrée")} · ${pluriel(resultats.length, "motif")}`;
  section.querySelector(".compteur")!.innerHTML = `<span>${total}</span>${n ? `<button class="ui-btn ui-btn--link ui-btn--sm" type="button" id="effacer">Effacer les filtres</button>` : ""}<span class="bascules">${boutonCompact()}</span>`;

  const grille = section.querySelector(".grille")!;
  grille.classList.toggle("compacte", compact());
  retenirListeMotifs("catalogue", entrees.map((e) => e.motif.id));
  remplirParLots(grille, entrees, (e) => carte(e.motif, e.variantes));
  const vide = section.querySelector<HTMLElement>(".vide")!;
  vide.hidden = resultats.length > 0;
  if (!resultats.length) {
    const aireVide = filtres.aire && !motifs.some((m) => m.aire === filtres.aire);
    vide.innerHTML = aireVide
      ? `<p>Aucun motif relevé ${esc(AIRES[filtres.aire as keyof typeof AIRES].lieu)} pour l’instant : les ouvrages du domaine public de cette aire sont en cours de dépouillement. Les motifs n’entrent qu’avec leur source.</p><button class="ui-btn ui-btn--outline ui-btn--sm" type="button" data-effacer>Voir toutes les aires</button>`
      : `<p>Aucun motif ne correspond${filtres.texte ? ` à «${FINE}${esc(filtres.texte)}${FINE}»` : ""}. Essayez un autre mot (nom, traduction ou île), ou retirez un filtre.</p><button class="ui-btn ui-btn--outline ui-btn--sm" type="button" data-effacer>Effacer les filtres</button>`;
  }

  section.querySelectorAll<SVGGElement>(".carte-pacifique [data-zone]").forEach((g) => {
    const actif = g.dataset.zone === filtres.aire;
    g.setAttribute("aria-pressed", String(actif));
    g.setAttribute("aria-label", `${AIRES[g.dataset.zone as keyof typeof AIRES].nom}${actif ? " (filtre actif)" : ""}`);
  });

  if (focusSur) {
    const el = section.querySelector<HTMLElement>(focusSur);
    if (el) {
      el.focus();
      if (el instanceof HTMLInputElement) el.setSelectionRange(el.value.length, el.value.length);
    }
  }
  ecrireAdresse();
}

function choisirAire(aire: string) {
  filtres = { ...filtres, aire: filtres.aire === aire ? "" : aire, ile: "" };
  dessiner();
}

let pret = false;
let premiere = true;
function preparer() {
  section.innerHTML = `
    ${friseDeco("frise-tete")}
    <div class="tete-vue"><div><h1 id="t-catalogue">Catalogue</h1>
      <p class="ui-note">Motifs relevés dans des ouvrages anciens du domaine public, chacun avec sa source.</p></div>
      <div class="rangee"><a class="ui-btn ui-btn--outline ui-btn--sm" href="#/apprendre">${icone("apprendre")}Apprendre les noms</a><a class="ui-btn ui-btn--outline ui-btn--sm" href="#/planches">${icone("planche")}Planches d’atelier</a></div>
    </div>
    <div class="catalogue">
      <div class="zone-filtres"></div>
      <details class="ui-card carte-pacifique" id="carte-aires">
        <summary><h2 class="ui-card__title" id="titre-carte">Carte des aires</h2>
          <span class="ui-card__description">Touchez une aire pour filtrer. Îles grossies, positions réelles.</span></summary>
        <div class="carte-defile">${carteAires()}</div>
      </details>
      <p class="compteur" aria-live="polite"></p>
      <div class="grille"></div>
      <div class="vide" hidden></div>
    </div>`;
  gererVariantes(section);
  section.addEventListener("input", (e) => {
    const cible = e.target as HTMLInputElement;
    if (cible.id === "recherche") {
      filtres = { ...filtres, texte: cible.value };
      dessiner("#recherche");
    }
  });
  section.addEventListener("change", (e) => {
    const cible = e.target as HTMLSelectElement;
    const cle = { "f-technique": "technique", "f-ile": "ile", "f-type": "type", "f-support": "support", "f-bibliotheque": "bibliotheque" }[cible.id] as keyof Filtres | undefined;
    if (cible.id === "f-tri") {
      tri = triCatalogue(cible.value);
      dessiner("#f-tri");
      return;
    }
    if (cible.id === "f-aire") {
      filtres = { ...filtres, aire: cible.value, ile: "" };
      dessiner("#f-aire");
      return;
    }
    if (cle) {
      if (cle === "bibliotheque") ecrireReglage("catalogue:bibliotheque", cible.value);
      filtres = { ...filtres, [cle]: cible.value };
      dessiner(`#${cible.id}`);
    }
  });
  section.addEventListener("click", (e) => {
    const cible = e.target as Element;
    if (cible.closest("#retirer-langue")) {
      filtres = { ...filtres, langue: "" };
      dessiner("#recherche");
      return;
    }
    if (cible.closest("#retirer-aire")) {
      filtres = { ...filtres, aire: "", ile: "" };
      dessiner("#f-aire");
      return;
    }
    if (cible.closest("[data-compact]")) {
      basculerCompact(section);
      section.querySelector<HTMLElement>("[data-compact]")?.focus();
      return;
    }
    const zone = cible.closest<SVGGElement>("[data-zone]");
    if (zone) return choisirAire(zone.dataset.zone ?? "");
    if (cible.closest("#effacer, [data-effacer]")) {
      filtres = { ...FILTRES_VIDES };
      dessiner("#recherche");
    }
  });
  section.addEventListener("keydown", (e) => {
    const zone = (e.target as Element).closest<SVGGElement>("[data-zone]");
    if (zone && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      choisirAire(zone.dataset.zone ?? "");
      section.querySelector<SVGGElement>(`[data-zone="${zone.dataset.zone}"]`)?.focus();
    }
  });
  pret = true;
}

export const vueCatalogue: Vue = {
  afficher(s, _params, requete) {
    section = s;
    if (!pret) preparer();
    if ([...requete.keys()].length) {
      tri = triCatalogue(requete.get("tri"));
      filtres = {
        texte: requete.get("q") ?? "",
        aire: requete.get("aire") ?? "",
        ile: requete.get("ile") ?? "",
        type: requete.get("type") ?? "",
        support: requete.get("support") ?? "",
        technique: requete.get("technique") ?? "",
        langue: requete.get("langue") ?? "",
        bibliotheque: (requete.get("bibliotheque") as Filtres["bibliotheque"]) ?? "",
      };
    } else if (premiere) filtres = { ...filtres, bibliotheque: reglage<Filtres["bibliotheque"]>("catalogue:bibliotheque", "") };
    premiere = false;
    dessiner();
  },
};

