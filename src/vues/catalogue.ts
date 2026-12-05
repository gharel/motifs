// Catalogue (spec 002) : recherche, filtres combinables, carte des aires, grille de cartes.

import { AIRES, MATIERES, ORDRE_AIRES, SUPPORTS, svgMotif, TECHNIQUES, tous, traduction, TYPES } from "../corpus";
import { filtrer, filtresActifs, FILTRES_VIDES, type Filtres } from "../coeur/recherche";
import { esc, FINE, icone, pluriel } from "../outils";
import type { Motif, Technique } from "../types";
import type { Vue } from "./vue";

let filtres: Filtres = { ...FILTRES_VIDES };
let section: HTMLElement;

const CARTE = `
<svg viewBox="0 0 320 170" role="group" aria-label="Carte du Pacifique sud-ouest : cliquez une aire pour filtrer">
  <rect class="ocean" x="0" y="0" width="320" height="170" rx="10"/>
  <g data-zone="vanuatu" role="button" tabindex="0"><title>Vanuatu</title><rect class="zone" x="20" y="45" width="38" height="62" rx="8"/>
    <circle class="ile" cx="40" cy="62" r="2.4"/><circle class="ile" cx="37" cy="70" r="2.6"/><circle class="ile" cx="43" cy="80" r="2.2"/><circle class="ile" cx="46" cy="90" r="2"/><circle class="ile" cx="48" cy="98" r="2"/>
    <text x="20" y="40">Vanuatu</text></g>
  <g data-zone="nouvelle-caledonie" role="button" tabindex="0"><title>Nouvelle-Calédonie</title><rect class="zone" x="4" y="104" width="62" height="40" rx="8"/>
    <path class="ile" d="M12 116 L44 136 L46 132 L16 113Z"/><circle class="ile" cx="50" cy="120" r="2"/><circle class="ile" cx="56" cy="127" r="2.4"/>
    <text x="4" y="158">Nouvelle-Calédonie</text></g>
  <g data-zone="polynesie" role="button" tabindex="0"><title>Polynésie</title><rect class="zone" x="200" y="88" width="92" height="64" rx="8"/>
    <circle class="ile" cx="218" cy="102" r="2.6"/><circle class="ile" cx="224" cy="104" r="1.8"/><circle class="ile" cx="246" cy="96" r="1.4"/><circle class="ile" cx="256" cy="100" r="1.4"/><circle class="ile" cx="266" cy="106" r="1.4"/><circle class="ile" cx="230" cy="138" r="1.6"/><circle class="ile" cx="270" cy="134" r="1.4"/>
    <text x="204" y="165">Polynésie</text></g>
  <g data-zone="marquises" role="button" tabindex="0"><title>Marquises</title><rect class="zone" x="244" y="18" width="52" height="40" rx="8"/>
    <circle class="ile" cx="258" cy="31" r="2.4"/><circle class="ile" cx="264" cy="34" r="1.6"/><circle class="ile" cx="261" cy="39" r="1.8"/><circle class="ile" cx="276" cy="42" r="2.4"/><circle class="ile" cx="274" cy="46" r="1.4"/><circle class="ile" cx="281" cy="50" r="1.6"/>
    <text x="244" y="13">Marquises</text></g>
</svg>`;

function options(valeurs: [string, string][], courant: string, tous: string): string {
  return `<option value="">${esc(tous)}</option>${valeurs.map(([v, l]) => `<option value="${esc(v)}"${v === courant ? " selected" : ""}>${esc(l)}</option>`).join("")}`;
}

export function carte(m: Motif): string {
  const trad = traduction(m);
  const aire = AIRES[m.aire];
  return `<a class="carte-motif" href="#/motif/${encodeURIComponent(m.id)}">
    <div class="vignette">${svgMotif(m, 'aria-hidden="true"', "photo")}${m.personnel ? '<span class="ui-badge">Mon motif</span>' : ""}</div>
    <div class="texte"><span class="nom">${esc(m.nom)}</span>${trad ? `<span class="trad">${esc(trad)}</span>` : ""}
    <span class="aire"><span class="pastille-aire" style="background:${aire.couleur}"></span>${esc(aire.nom)}${m.ile ? ` · ${esc(m.ile)}` : ""}</span></div>
  </a>`;
}

function ecrireAdresse() {
  const p = new URLSearchParams();
  if (filtres.texte) p.set("q", filtres.texte);
  for (const cle of ["technique", "aire", "ile", "type", "support", "bibliotheque"] as const) if (filtres[cle]) p.set(cle, filtres[cle]);
  const requete = p.toString();
  history.replaceState(null, "", `#/catalogue${requete ? `?${requete}` : ""}`);
}

function dessiner(focusSur?: string) {
  const motifs = tous();
  const resultats = filtrer(motifs, filtres);
  const baseIles = filtrer(motifs, { ...filtres, ile: "", texte: "" });
  const iles = [...new Set(baseIles.map((m) => m.ile).filter((x): x is string => !!x))].sort((a, b) => a.localeCompare(b, "fr"));
  const parAire = (a: string) => filtrer(motifs, { ...filtres, aire: a, ile: "" }).length;
  const aMesMotifs = motifs.some((m) => m.personnel);
  const n = filtresActifs(filtres);
  const techniques = (Object.keys(TECHNIQUES) as Technique[]).filter((t) => motifs.some((m) => m.techniques?.includes(t)));
  const matieres = MATIERES.filter((s) => motifs.some((m) => m.supports.includes(s)));

  section.querySelector(".zone-filtres")!.innerHTML = `
    <div class="rangee barre-filtres">
      <label class="recherche"><span class="sr-only">Rechercher un motif</span>${icone("recherche")}
        <input class="ui-input" type="search" id="recherche" placeholder="Nom, traduction, île${FINE}: crabe, poii…" value="${esc(filtres.texte)}" autocomplete="off" enterkeyhint="search" /></label>
      <div class="defilant selecteurs"><select class="ui-select" id="f-technique" aria-label="Technique">${options(techniques.map((t) => [t, TECHNIQUES[t]]), filtres.technique, "Toutes les techniques")}</select>
      <select class="ui-select" id="f-type" aria-label="Sujet">${options(Object.entries(TYPES), filtres.type, "Tous les sujets")}</select>
      <select class="ui-select" id="f-ile" aria-label="Île">${options(iles.map((i) => [i, i]), filtres.ile, "Toutes les îles")}</select>
      <select class="ui-select" id="f-support" aria-label="Matière">${options(matieres.map((s) => [s, SUPPORTS[s]]), filtres.support, "Toutes les matières")}</select>
      ${aMesMotifs ? `<select class="ui-select" id="f-bibliotheque" aria-label="Bibliothèque">${options([["publique", "Bibliothèque publique"], ["mienne", "Mes motifs"]], filtres.bibliotheque, "Toutes les bibliothèques")}</select>` : ""}</div>
    </div>
    <div class="filtres defilant" role="group" aria-label="Aire culturelle">
      <button class="puce" type="button" aria-pressed="${!filtres.aire}" data-aire="">Toutes les aires</button>
      ${ORDRE_AIRES.map((a) => `<button class="puce" type="button" aria-pressed="${filtres.aire === a}" data-aire="${a}"><span class="pastille-aire" style="background:${AIRES[a].couleur}"></span>${AIRES[a].nom} <span class="discret">(${parAire(a)})</span></button>`).join("")}
    </div>`;

  section.querySelector(".compteur")!.innerHTML = `<span>${pluriel(resultats.length, "motif")}</span>${n ? `<button class="ui-btn ui-btn--link ui-btn--sm" type="button" id="effacer">Effacer les filtres</button>` : ""}`;

  const grille = section.querySelector(".grille")!;
  grille.innerHTML = resultats.map(carte).join("");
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
function preparer() {
  section.innerHTML = `
    <div class="tete-vue"><div><h1 id="t-catalogue">Catalogue</h1>
      <p class="ui-note">Motifs relevés dans des ouvrages anciens du domaine public, chacun avec sa source.</p></div>
      <div class="rangee"><a class="ui-btn ui-btn--outline ui-btn--sm" href="#/apprendre">${icone("apprendre")}Apprendre les noms</a><a class="ui-btn ui-btn--outline ui-btn--sm" href="#/planches">${icone("planche")}Planches d’atelier</a></div>
    </div>
    <div class="catalogue">
      <div>
        <div class="zone-filtres"></div>
        <p class="compteur" aria-live="polite"></p>
        <div class="grille"></div>
        <div class="vide" hidden></div>
      </div>
      <aside class="ui-card carte-pacifique" aria-labelledby="titre-carte">
        <div class="ui-card__header"><h2 class="ui-card__title" id="titre-carte">Carte des aires</h2>
          <p class="ui-card__description">Touchez une aire pour filtrer. Îles grossies, positions réelles.</p></div>
        ${CARTE}
      </aside>
    </div>`;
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
    if (cle) {
      filtres = { ...filtres, [cle]: cible.value };
      dessiner(`#${cible.id}`);
    }
  });
  section.addEventListener("click", (e) => {
    const cible = e.target as Element;
    const puce = cible.closest<HTMLElement>(".puce[data-aire]");
    if (puce) {
      filtres = { ...filtres, aire: puce.dataset.aire ?? "", ile: "" };
      dessiner(`.puce[data-aire="${puce.dataset.aire}"]`);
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
    if ([...requete.keys()].length)
      filtres = {
        texte: requete.get("q") ?? "",
        aire: requete.get("aire") ?? "",
        ile: requete.get("ile") ?? "",
        type: requete.get("type") ?? "",
        support: requete.get("support") ?? "",
        technique: requete.get("technique") ?? "",
        bibliotheque: (requete.get("bibliotheque") as Filtres["bibliotheque"]) ?? "",
      };
    dessiner();
  },
};

