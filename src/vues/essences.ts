// Essences du Pacifique (proposition 014) : chaque donnée renvoie à une référence de la fiche ; rien sans source.

import { AIRES, ORDRE_AIRES } from "../corpus";
import essencesJson from "../donnees/essences.json";
import { esc, icone } from "../outils";
import type { Aire } from "../types";
import type { Vue } from "./vue";

interface Ref {
  source: number;
  aire?: Aire;
}
interface Essence {
  id: string;
  num?: number;
  nomLatin: string;
  famille?: string;
  noms: (Ref & { nom: string; langue?: string })[];
  aires: Aire[];
  densite?: (Ref & { valeur: string }) | null;
  durete?: (Ref & { texte: string }) | null;
  usages?: (Ref & { texte: string })[] | null;
  protection?: (Ref & { texte: string })[] | null;
  uicn?: (Ref & { texte: string }) | null;
  remarques?: (Ref & { texte: string })[] | null;
  sources: { n: number; titre: string; auteur?: string; annee?: number | string; url?: string; note?: string }[];
  images?: ImageEssence[];
}
// Spec 024 : arbre, feuille, écorce et bois de l’espèce, sous licence libre, auteur et page d’origine affichés.
interface ImageEssence {
  vue: "arbre" | "feuille" | "ecorce" | "bois";
  fichier: string;
  auteur: string;
  licence: string;
  lienLicence?: string;
  source: string;
  largeur?: number;
  hauteur?: number;
}
const VUES = [
  ["arbre", "Arbre"],
  ["feuille", "Feuille"],
  ["ecorce", "Écorce"],
  ["bois", "Bois"],
] as const;

function vues(e: Essence): string {
  const cases = VUES.map(([v, titre]) => {
    const i = e.images?.find((x) => x.vue === v);
    if (!i) return `<figure class="vue-essence vue-essence--vide"><div class="vue-essence__cadre"><span class="ui-note">Pas d’image libre trouvée</span></div><figcaption><strong>${titre}</strong></figcaption></figure>`;
    const src = `./essences/${esc(i.fichier)}`;
    const dims = i.largeur && i.hauteur ? ` width="${i.largeur}" height="${i.hauteur}"` : "";
    const licence = i.lienLicence ? `<a href="${esc(i.lienLicence)}" target="_blank" rel="noopener">${esc(i.licence)}</a>` : esc(i.licence);
    return `<figure class="vue-essence"><a class="vue-essence__cadre" href="${src}" target="_blank" rel="noopener" aria-label="${titre} de ${esc(e.nomLatin)}, ouvrir en grand"><img src="${src}" alt="${titre} de ${esc(e.nomLatin)}" loading="lazy" decoding="async"${dims}></a>
      <figcaption><strong>${titre}</strong><span>${esc(i.auteur)}, ${licence}, <a href="${esc(i.source)}" target="_blank" rel="noopener">source</a></span></figcaption></figure>`;
  });
  return `<div class="pile-serree"><h3>En images</h3><div class="vues-essence">${cases.join("")}</div></div>`;
}

const ESSENCES = essencesJson as unknown as Essence[];
// Seules les aires où une essence est nommée ou poussent ont leur bouton de filtre.
const AIRES_ESSENCES = ORDRE_AIRES.filter((a) => ESSENCES.some((e) => e.aires.includes(a) || e.noms.some((n) => n.aire === a)));

const ref = (e: Essence, r: Ref) => `<sup><a href="#/essences?e=${encodeURIComponent(e.id)}#src-${e.id}-${r.source}" data-src="src-${e.id}-${r.source}" aria-label="référence ${r.source}">[${r.source}]</a></sup>`;
const pastille = (a: Aire) => `<span class="pastille-aire" style="background:${AIRES[a].couleur}" aria-hidden="true"></span>`;

function fiche(e: Essence): string {
  const parAire = ORDRE_AIRES.map((a) => [a, e.noms.filter((n) => n.aire === a)] as const).filter(([, l]) => l.length);
  const sansAire = e.noms.filter((n) => !n.aire);
  const liste = (titre: string, items: (Ref & { texte: string })[] | null | undefined, classe = "") =>
    items?.length
      ? `<div class="pile-serree ${classe}"><h3>${titre}</h3><ul class="liste-essence">${items.map((u) => `<li>${u.aire ? `${pastille(u.aire)}<span class="sr-only">${AIRES[u.aire].nom} : </span>` : ""}${esc(u.texte)}${ref(e, u)}</li>`).join("")}</ul></div>`
      : "";
  return `<article class="ui-card pile" id="essence-${e.id}">
    <div><h2><i>${esc(e.nomLatin)}</i></h2>${e.famille ? `<p class="ui-note">${esc(e.famille)}</p>` : ""}<p class="petit ref-id">Essence n°${"\u00a0"}${e.num ?? "?"} · <code class="ref-id-valeur">${esc(e.id)}</code></p></div>
    ${vues(e)}
    <div class="pile-serree"><h3>Noms</h3>
      ${parAire.map(([a, l]) => `<p>${pastille(a)}<strong>${AIRES[a].nom}</strong> : ${l.map((n) => `${esc(n.nom)}${n.langue && n.langue !== "français" ? ` <span class="ui-note">(${esc(n.langue)})</span>` : ""}${ref(e, n)}`).join(", ")}</p>`).join("")}
      ${sansAire.length ? `<p>${sansAire.map((n) => `${esc(n.nom)}${ref(e, n)}`).join(", ")}</p>` : ""}
    </div>
    ${e.densite || e.durete ? `<div class="pile-serree"><h3>Le bois</h3>${e.densite ? `<p>Densité : ${esc(e.densite.valeur)}${ref(e, e.densite)}</p>` : ""}${e.durete ? `<p>${esc(e.durete.texte)}${ref(e, e.durete)}</p>` : ""}</div>` : ""}
    ${liste("Usages anciens attestés", e.usages)}
    ${e.protection?.length ? `<div class="ui-alert" role="note">${icone("alerte")}<div class="ui-alert__title">Protection et coupe</div><div class="ui-alert__description"><ul class="liste-essence">${e.protection.map((p) => `<li>${p.aire ? `${pastille(p.aire)}` : ""}${esc(p.texte)}${ref(e, p)}</li>`).join("")}</ul></div></div>` : ""}
    ${e.uicn ? `<p class="ui-note">Liste rouge de l’UICN : ${esc(e.uicn.texte)}${ref(e, e.uicn)}</p>` : ""}
    ${liste("Remarques", e.remarques)}
    <details><summary>Références (${e.sources.length})</summary><ol class="sources-essence">${e.sources
      .map((s) => `<li id="src-${e.id}-${s.n}" value="${s.n}">${s.auteur ? `${esc(s.auteur)}, ` : ""}${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.titre)}</a>` : esc(s.titre)}${s.annee ? ` (${esc(s.annee)})` : ""}${s.note ? `. ${esc(s.note)}` : ""}</li>`)
      .join("")}</ol></details>
  </article>`;
}

let aire: Aire | "" = "";

function afficherListe(section: HTMLElement) {
  const liste = ESSENCES.filter((e) => !aire || e.aires.includes(aire) || e.noms.some((n) => n.aire === aire));
  section.querySelector(".essences")!.innerHTML = liste.map(fiche).join("");
  section.querySelectorAll<HTMLElement>("[data-aire]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.aire === aire)));
  section.querySelector("#compte-essences")!.textContent = `${liste.length} essence${liste.length > 1 ? "s" : ""}`;
}

export const vueEssences: Vue = {
  afficher(section, _p, requete) {
    section.innerHTML = `
      <a class="ui-btn ui-btn--link retour" href="#/carnet">${icone("retour")}Carnet</a>
      <div class="tete-vue"><div><h1 id="t-essences">Essences du Pacifique</h1><p class="ui-note">Bois sculptés dans le Pacifique, de la Nouvelle-Zélande à Hawaï et de la Papouasie-Nouvelle-Guinée à Rapa Nui. Chaque donnée renvoie à sa référence ; ce qu’aucune source ne donne n’est pas écrit.</p></div></div>
      <div class="filtres defilant" role="group" aria-label="Aire">
        <button class="puce" type="button" data-aire="">Toutes les aires</button>
        ${AIRES_ESSENCES.map((a) => `<button class="puce" type="button" data-aire="${a}">${pastille(a)}${AIRES[a].nom}</button>`).join("")}
      </div>
      <p class="ui-note" id="compte-essences" role="status" style="margin:8px 0 12px"></p>
      <div class="essences"></div>`;
    section.querySelector(".filtres")!.addEventListener("click", (e) => {
      const b = (e.target as Element).closest<HTMLElement>("[data-aire]");
      if (!b) return;
      aire = b.dataset.aire as Aire | "";
      afficherListe(section);
    });
    section.querySelector(".essences")!.addEventListener("click", (e) => {
      const a = (e.target as Element).closest<HTMLAnchorElement>("[data-src]");
      if (!a) return;
      e.preventDefault();
      const cible = section.querySelector<HTMLElement>(`#${a.dataset.src}`);
      if (!cible) return;
      cible.closest("details")!.open = true;
      cible.scrollIntoView({ block: "center" });
      cible.classList.add("surligne");
      setTimeout(() => cible.classList.remove("surligne"), 1600);
    });
    afficherListe(section);
    const e = requete.get("e");
    if (e) section.querySelector(`#essence-${CSS.escape(e)}`)?.scrollIntoView();
  },
};
