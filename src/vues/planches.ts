// Planches d’atelier (proposition 015) : jusqu’à 12 motifs, PDF A4 (6 par page) ou A3 (9 par page), nom, aire et source.

import { planchesPdf } from "../coeur/gabarit";
import { normaliser } from "../coeur/recherche";
import { AIRES, motif, referenceReleve, svgMotif, tous } from "../corpus";
import { dessinMotif } from "../dessin";
import { annoncer, esc, icone, nomDeFichier, telecharger } from "../outils";
import { ecrireReglage, reglage } from "../stockage";
import type { Motif } from "../types";
import { avertirAvantExport } from "./gabarit";
import { remplirParLots } from "./lots";
import type { Vue } from "./vue";

const MAX = 12;
let section: HTMLElement;
let choisis: string[] = [];
let format: "a4" | "a3" = "a4";
let titre = "Planche d’atelier";
let filtre = "";

function sauver() {
  ecrireReglage("planches", { choisis, format, titre });
}

function caseMotif(m: Motif): string {
  const pris = choisis.includes(m.id);
  return `<label class="choix-planche${pris ? " pris" : ""}"><input type="checkbox" value="${esc(m.id)}"${pris ? " checked" : ""}${!pris && choisis.length >= MAX ? " disabled" : ""} /><span class="vignette">${svgMotif(m, 'aria-hidden="true"', "photo")}</span><span class="nom">${esc(m.nom)}</span><span class="ui-note">${esc(AIRES[m.aire].nom)}</span></label>`;
}

/** Liste filtrée, affichée par lots (spec 022) ; les lots suivants lisent `choisis` au moment où ils arrivent. */
function dessinerGrille() {
  const q = normaliser(filtre);
  const liste = tous().filter((m) => !q || normaliser(`${m.nom} ${m.autresNoms.join(" ")} ${AIRES[m.aire].nom} ${m.ile ?? ""} ${m.dires.map((d) => d.texte).join(" ")}`).includes(q));
  remplirParLots(section.querySelector("#grille-planche")!, liste, caseMotif);
}

/** Coches, états « pris » et cases bloquées (maximum atteint) mis à jour sur place, sans redessiner la grille. */
function majCoches() {
  section.querySelectorAll<HTMLInputElement>("#grille-planche input[type=checkbox]").forEach((c) => {
    const pris = choisis.includes(c.value);
    c.checked = pris;
    c.disabled = !pris && choisis.length >= MAX;
    c.closest(".choix-planche")?.classList.toggle("pris", pris);
  });
}

function resume(): string {
  const parPage = format === "a4" ? 6 : 9;
  const pages = Math.max(1, Math.ceil(choisis.length / parPage));
  return choisis.length
    ? `${choisis.length}${" "}motif${choisis.length > 1 ? "s" : ""} sur ${MAX} · ${pages} page${pages > 1 ? "s" : ""} ${format.toUpperCase()}`
    : `Aucun motif choisi (jusqu’à ${MAX})`;
}

function rafraichir() {
  section.querySelector("#resume-planche")!.textContent = resume();
  section.querySelector<HTMLButtonElement>("#pdf-planche")!.disabled = !choisis.length;
}

export const vuePlanches: Vue = {
  afficher(s, _p, requete) {
    section = s;
    const r = reglage<{ choisis: string[]; format: "a4" | "a3"; titre: string }>("planches", { choisis: [], format: "a4", titre: "Planche d’atelier" });
    choisis = r.choisis.filter((id) => motif(id)).slice(0, MAX);
    format = r.format;
    titre = r.titre;
    const ajout = requete.get("m");
    if (ajout && motif(ajout) && !choisis.includes(ajout) && choisis.length < MAX) choisis.push(ajout);
    section.innerHTML = `
      <a class="ui-btn ui-btn--link retour" href="#/catalogue">${icone("retour")}Catalogue</a>
      <div class="tete-vue"><div><h1 id="t-planches">Planches d’atelier</h1><p class="ui-note">Une feuille à punaiser au-dessus de l’établi : chaque motif avec son nom, son aire et sa source.</p></div></div>
      <div class="ui-card champs" style="margin-bottom:16px">
        <div class="champ-ligne repliable">
          <label class="ui-field"><span class="ui-label">Titre</span><input class="ui-input" id="titre-planche" maxlength="80" value="${esc(titre)}" /></label>
          <div class="ui-field"><span class="ui-label">Format</span><div class="ui-tabs" role="radiogroup" aria-label="Format">${(["a4", "a3"] as const).map((f) => `<button class="ui-tabs__trigger" type="button" role="radio" aria-checked="${f === format}" data-format="${f}">${f.toUpperCase()} (${f === "a4" ? 6 : 9} par page)</button>`).join("")}</div></div>
        </div>
        <div class="rangee" style="justify-content:space-between">
          <p id="resume-planche" role="status" style="font-weight:600"></p>
          <div class="rangee"><button class="ui-btn ui-btn--ghost ui-btn--sm" type="button" id="vider-planche">Tout retirer</button><button class="ui-btn" type="button" id="pdf-planche">${icone("telecharger")}Télécharger le PDF</button></div>
        </div>
      </div>
      <label class="recherche" style="max-width:420px;display:block;margin-bottom:12px"><span class="sr-only">Chercher un motif</span>${icone("recherche")}<input class="ui-input" type="search" id="filtre-planche" placeholder="Nom, traduction, île…" value="${esc(filtre)}" /></label>
      <div class="grille grille-planche" id="grille-planche"></div>`;
    dessinerGrille();
    rafraichir();
    section.oninput = (e) => {
      const c = e.target as HTMLInputElement;
      if (c.id === "filtre-planche") {
        filtre = c.value;
        dessinerGrille();
      } else if (c.id === "titre-planche") {
        titre = c.value.trim() || "Planche d’atelier";
        sauver();
      }
    };
    section.onchange = (e) => {
      const c = e.target as HTMLInputElement;
      if (c.type !== "checkbox") return;
      if (c.checked && choisis.length < MAX) choisis.push(c.value);
      else choisis = choisis.filter((id) => id !== c.value);
      sauver();
      majCoches();
      rafraichir();
    };
    section.onclick = async (e) => {
      const b = (e.target as Element).closest<HTMLElement>("button");
      if (!b) return;
      if (b.dataset.format) {
        format = b.dataset.format as "a4" | "a3";
        section.querySelectorAll("[data-format]").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
        sauver();
        rafraichir();
      } else if (b.id === "vider-planche") {
        choisis = [];
        sauver();
        majCoches();
        rafraichir();
      } else if (b.id === "pdf-planche") {
        if (!choisis.length || !(await avertirAvantExport(choisis))) return;
        const cases = choisis.map((id) => {
          const m = motif(id)!;
          return { titre: m.nom, legende: `${AIRES[m.aire].nom} · ${referenceReleve(m)}`, dessin: dessinMotif(m, 100) };
        });
        telecharger(new Blob([planchesPdf(cases, format, titre) as BlobPart], { type: "application/pdf" }), `${nomDeFichier(titre)}.pdf`);
        annoncer("Planche téléchargée.");
      }
    };
  },
};
