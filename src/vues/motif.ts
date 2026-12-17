// Fiche motif (spec 003) : tracé en grand, ce que disent les sources, relevé, statut d’usage,
// actions vers l’atelier, le gabarit et le calque, voisins de la même aire.

import { cleMotif, regrouper, trier } from "../coeur/entrees";
import { voisinage, type Voisinage } from "../coeur/voisins";
import { AIRES, alerteUsage, citationCourte, ileDistincte, lienReleve, MATIERES, motif, referenceReleve, source, SUPPORTS, svgMotif, TECHNIQUES, tous, TYPES } from "../corpus";
import { ajouterALaFrise, MAX_SEQUENCE } from "../etat-atelier";
import { suivreBalayage } from "../fiches";
import { adresseRetour, listeDeRetour, listeMotifsRetenue } from "../navigation";
import { annoncer, esc, FINE, icone, NBSP, naviguer } from "../outils";
import type { Dire, Motif, MonMotif, Source } from "../types";
import { zoomable } from "../zoom";
import { ajouterAuCarnet } from "./carnet";
import type { Vue } from "./vue";

/** Badge de la fiche (demande du 6 décembre 2026) : un lien vers le catalogue filtré sur ce seul critère. */
function badgeLien(filtre: Record<string, string>, variante: "" | "outline" | "secondary", contenu: string, perso: boolean): string {
  const classe = `ui-badge${variante ? ` ui-badge--${variante}` : ""}`;
  if (perso) filtre = { ...filtre, bibliotheque: "mienne" };
  return `<a class="${classe} badge-lien" href="#/catalogue?${new URLSearchParams(filtre)}">${contenu}</a>`;
}

export const DEPOT = "https://github.com/gharel/motifs";

export function citationComplete(s: Source): string {
  const morceaux = [esc(s.auteur), `<em>${esc(s.titre)}</em>`];
  if (s.collection) morceaux.push(esc(s.collection));
  if (s.lieu) morceaux.push(esc(s.lieu));
  morceaux.push(esc(String(s.annee)));
  return morceaux.join(", ");
}

/** « Photographie de… », « Dessin de… » ou « Gravure de… » : l’image de la source montrée sur la fiche (spec 020). */
/** Onglet de l’image d’origine : le dessin, la gravure, la sculpture ou la photographie. */
function libellePhoto(m: Motif): string {
  return m.image === "dessin" ? "Dessin" : m.image === "gravure" ? "Gravure" : m.supports.includes("tatouage") ? "Photo" : "Sculpture";
}

function legendeImage(m: Motif): string {
  const nature = m.image === "dessin" ? "Dessin" : m.image === "gravure" ? "Gravure" : "Photographie";
  return m.personnel ? `${nature} de ${m.nom}` : `${nature} de ${m.nom}, d’après ${citationCourte(m.releve.source)}`;
}

function dire(d: Dire): string {
  const nature = d.nature === "traduction" ? "Traduction du nom" : "Sens rapporté";
  const ref = `${citationCourte(d.source)}${d.page ? `, p.${NBSP}${d.page}` : ""}`;
  return `<div><dt>${nature}</dt><dd><strong>${esc(d.texte)}</strong>${d.original ? ` <span class="cite">(«${FINE}${esc(d.original)}${FINE}»)</span>` : ""}</dd><dd class="cite">${esc(ref)}</dd></div>`;
}

function voisins(m: Motif): Motif[] {
  const memeAire = tous().filter((v) => v.id !== m.id && v.aire === m.aire && !v.personnel);
  const planche = memeAire.filter((v) => v.releve.source === m.releve.source && v.releve.planche && v.releve.planche === m.releve.planche);
  const type = memeAire.filter((v) => v.type === m.type && !planche.includes(v));
  return [...planche, ...type].slice(0, 8);
}

/**
 * Place du motif dans la liste d’où l’on vient (filtrée et triée, un identifiant par entrée) ; à défaut,
 * dans l’ordre du catalogue (ou de Mes motifs pour un motif personnel).
 */
function placeDansLaListe(m: Motif): Voisinage | null {
  const cle = (id: string) => {
    const x = motif(id);
    return x ? cleMotif(x) : id;
  };
  const retenue = listeMotifsRetenue();
  const v = retenue && voisinage(retenue.ids, m.id, cle);
  if (v) return v;
  const defaut = regrouper(tous().filter((x) => !!x.personnel === !!m.personnel)).map((e) => e.motif.id);
  return voisinage(defaut, m.id, cle);
}

export function lienSignalement(m: Motif, champ = ""): string {
  const titre = `Erreur sur le motif ${m.nom} (${m.id})`;
  const corps = `Motif : ${m.nom} (${m.id})\nRelevé : ${referenceReleve(m)}\nChamp concerné : ${champ}\n\nCe qui ne va pas :\n\nSource proposée (ouvrage, page, lien) :\n`;
  return `${DEPOT}/issues/new?title=${encodeURIComponent(titre)}&body=${encodeURIComponent(corps)}`;
}

function contenu(m: Motif): string {
  const aire = AIRES[m.aire];
  const src = source(m.releve.source);
  const alerte = alerteUsage(m);
  const lien = lienReleve(m);
  const perso = m.personnel ? (m as MonMotif) : null;
  const r = m.releve;
  const emplacement = [r.planche ? `planche ${r.planche}` : "", r.figure ? `figure ${r.figure}` : "", r.page ? `p.${NBSP}${r.page}` : "", r.pagePdf != null ? `page ${r.pagePdf + 1} du PDF` : ""].filter(Boolean).join(", ");
  const sansSens =
    m.releve.source === "handy-1922"
      ? `<div><dt>Sens</dt><dd>Non documenté. Handy note qu’à la fin de la pratique, la seule chose sûre était que les motifs passaient pour décoratifs ; elle ne traduit les noms que lorsque la traduction paraît fiable.</dd><dd class="cite">Handy 1922, p.${NBSP}24</dd></div>`
      : `<div><dt>Sens</dt><dd>Non documenté.</dd></div>`;
  const v = voisins(m);
  const cle = cleMotif(m);
  const variantes = cle === m.id ? [] : trier(tous().filter((x) => cleMotif(x) === cle), "livre");
  const rang = variantes.findIndex((x) => x.id === m.id);
  const voisine = (pas: number) => variantes[(rang + pas + variantes.length) % variantes.length];
  const navVariantes =
    variantes.length > 1
      ? `<button class="ui-btn ui-btn--outline ui-btn--icon ui-btn--sm variante-nav precedente" type="button" data-variante="${esc(voisine(-1).id)}" aria-label="Variante précédente : ${esc(voisine(-1).nom)}" title="Variante précédente">${icone("gauche")}</button>
         <button class="ui-btn ui-btn--outline ui-btn--icon ui-btn--sm variante-nav suivante" type="button" data-variante="${esc(voisine(1).id)}" aria-label="Variante suivante : ${esc(voisine(1).nom)}" title="Variante suivante">${icone("droite")}</button>
         <span class="variante-compteur">Variante ${rang + 1}${NBSP}/${NBSP}${variantes.length}</span>`
      : "";
  const liste = listeDeRetour(m.personnel ? "mes-motifs" : "catalogue");
  const place = placeDansLaListe(m);
  const nomDe = (id: string | null) => (id ? (motif(id)?.nom ?? "") : "");
  const bouton = (sens: "precedent" | "suivant", cible: string | null) =>
    `<button class="ui-btn ui-btn--outline ui-btn--icon ui-btn--sm" type="button" data-fiche="${sens}" ${cible ? `data-cible="${esc(cible)}"` : "disabled"} aria-label="${sens === "precedent" ? "Motif précédent" : "Motif suivant"}${cible ? `${FINE}: ${esc(nomDe(cible))}` : " (aucun)"}" title="${sens === "precedent" ? "Motif précédent" : "Motif suivant"}">${icone(sens === "precedent" ? "gauche" : "droite")}</button>`;
  return `
    <div class="entete-fiche">
      <a class="ui-btn ui-btn--link retour" href="${adresseRetour(liste)}">${icone("retour")}${liste === "mes-motifs" ? "Mes motifs" : "Catalogue"}</a>
      ${
        place && place.total > 1
          ? `<nav class="nav-fiches" aria-label="Fiche précédente ou suivante">${bouton("precedent", place.precedent)}<span class="nav-fiches__rang">${place.rang + 1}${NBSP}/${NBSP}${place.total}</span>${bouton("suivant", place.suivant)}</nav>`
          : ""
      }
    </div>
    <div class="titre-fiche">
      <h1 id="t-motif">${esc(m.nom)}</h1>
      ${m.sansNom ? `<p class="discret">La source ne donne pas de nom à ce motif${FINE}: titre descriptif.</p>` : ""}
      ${m.graphieActuelle ? `<p class="discret">Graphie actuelle${FINE}: ${esc(m.graphieActuelle)}</p>` : ""}
      ${m.autresNoms.length ? `<p class="discret">Autres noms${FINE}: ${m.autresNoms.map(esc).join(", ")}</p>` : ""}
      <div class="badges">
        ${badgeLien({ aire: m.aire }, "outline", `<span class="pastille-aire" style="background:${aire.couleur}"></span>${esc(aire.nom)}`, !!perso)}
        ${ileDistincte(m) ? badgeLien({ aire: m.aire, ile: m.ile! }, "secondary", esc(ileDistincte(m)!), !!perso) : ""}
        ${(m.techniques ?? []).map((t) => badgeLien({ technique: t }, "", esc(TECHNIQUES[t] ?? t), !!perso)).join("")}
        ${badgeLien({ type: m.type }, "secondary", esc(TYPES[m.type]), !!perso)}
        ${m.supports
          .filter((s) => !m.techniques?.length || MATIERES.includes(s))
          .map((s) => badgeLien({ support: s }, "secondary", esc(SUPPORTS[s] ?? s), !!perso))
          .join("")}
        ${m.langue && !m.sansNom ? badgeLien({ langue: m.langue }, "outline", `Nom ${esc(m.langue)}`, !!perso) : ""}
        ${perso ? '<span class="ui-badge">Mon motif</span>' : ""}
      </div>
      <p class="petit ref-id">${perso ? "Motif perso" : "Motif"} n°${NBSP}${m.num ?? "?"} · <code class="ref-id-valeur">${esc(m.id)}</code></p>
    </div>
    <div class="fiche">
      <div class="pile">
        ${
          m.photo
            ? `<div class="ui-tabs ui-tabs--block" role="radiogroup" aria-label="Affichage" id="affichage">
                <button class="ui-tabs__trigger" type="button" role="radio" aria-checked="true" data-affichage="photo">${libellePhoto(m)}</button>
                <button class="ui-tabs__trigger" type="button" role="radio" aria-checked="false" data-affichage="contour">Contour</button></div>`
            : ""
        }
        <div class="planche${m.photo ? " vue-photo" : ""}" id="planche" data-sans-balayage style="--aire:${AIRES[m.aire].couleur}" role="group" aria-label="${m.photo ? libellePhoto(m) : "Tracé du motif"} ${esc(m.nom)} : faites glisser pour déplacer, pincez ou utilisez les boutons pour zoomer">
          ${svgMotif(m, `role="img" aria-label="${m.photo ? esc(legendeImage(m)) : `Tracé du motif ${esc(m.nom)}`}"`, "les-deux")}
          ${navVariantes}
          <div class="commandes">
            <button class="ui-btn ui-btn--outline ui-btn--icon ui-btn--sm" type="button" data-zoom="plus" aria-label="Zoomer" title="Zoomer">${icone("zoomplus")}</button>
            <button class="ui-btn ui-btn--outline ui-btn--icon ui-btn--sm" type="button" data-zoom="moins" aria-label="Dézoomer" title="Dézoomer">${icone("zoommoins")}</button>
            <button class="ui-btn ui-btn--outline ui-btn--icon ui-btn--sm" type="button" data-zoom="zero" aria-label="Vue d’ensemble" title="Vue d’ensemble">${icone("pleinecran")}</button>
          </div>
        </div>
        <div class="rangee">
          <button class="ui-btn" type="button" id="vers-frise">${icone("plus")}Ajouter à une frise</button>
          <a class="ui-btn ui-btn--outline" href="#/gabarit/motif/${encodeURIComponent(m.id)}">Gabarit à l’échelle</a>
          <a class="ui-btn ui-btn--outline" href="#/calque/motif/${encodeURIComponent(m.id)}">Calque</a>
        </div>
        <div class="rangee outils-motif">
          <button class="ui-btn ui-btn--ghost ui-btn--sm" type="button" id="vers-carnet">${icone("carnet")}Ajouter au carnet</button>
          <a class="ui-btn ui-btn--ghost ui-btn--sm" href="#/profondeurs/${encodeURIComponent(m.id)}">${icone("couches")}Niveaux de profondeur</a>
          <a class="ui-btn ui-btn--ghost ui-btn--sm" href="#/apercu/motif/${encodeURIComponent(m.id)}">${icone("oeil")}Aperçu sur la pièce</a>
          ${m.ordreTrace ? `<a class="ui-btn ui-btn--ghost ui-btn--sm" href="#/motif/${encodeURIComponent(m.id)}?trace=1">${icone("lecture")}Tracé animé</a>` : ""}
          ${perso ? `<a class="ui-btn ui-btn--ghost ui-btn--sm" href="#/import/${encodeURIComponent(m.id)}">${icone("crayon")}Modifier</a>` : ""}
          <a class="ui-btn ui-btn--ghost ui-btn--sm" href="#/editeur/${encodeURIComponent(m.id)}">${icone("points")}${perso ? "Éditer le tracé" : "Éditer une copie"}</a>
        </div>
      </div>
      <div class="pile">
        ${
          perso
            ? `<div class="ui-card"><div class="ui-card__header"><h2 class="ui-card__title">Mon relevé</h2></div>
                <dl class="dl"><div><dt>Source</dt><dd>${perso.sourceLibre ? esc(perso.sourceLibre) : "Non renseignée : pensez à noter d’où vient ce motif."}</dd></div>
                ${perso.note ? `<div><dt>Note</dt><dd>${esc(perso.note)}</dd></div>` : ""}</dl></div>`
            : `<div class="ui-card"><div class="ui-card__header"><h2 class="ui-card__title">Ce que disent les sources</h2></div>
                <dl class="dl">${m.dires.map(dire).join("")}${m.dires.some((d) => d.nature === "rapporte") ? "" : sansSens}</dl></div>
              <div class="ui-card"><div class="ui-card__header"><h2 class="ui-card__title">Relevé</h2></div>
                <dl class="dl">
                  <div><dt>Source</dt><dd>${src ? citationComplete(src) : esc(r.source)}</dd></div>
                  ${emplacement ? `<div><dt>Emplacement</dt><dd>${esc(emplacement)}</dd></div>` : ""}
                  ${r.contexte ? `<div><dt>Contexte</dt><dd>${esc(r.contexte)}</dd></div>` : ""}
                  <div><dt>Statut</dt><dd>${esc(src?.statut ?? "")} · ${m.photo ? `${m.image ?? "photographie"} de la source dans le domaine public ; contour sous licence ${esc(m.licenceTrace)}` : `tracé sous licence ${esc(m.licenceTrace)}`}</dd></div>
                  <div><dt>Citer</dt><dd class="cite">${esc(m.nom)}, ${esc(aire.nom)}, d’après ${esc(referenceReleve(m))}. Tracé Motifs, ${esc(m.licenceTrace)}.</dd></div>
                </dl>
                ${lien ? `<p style="margin-top:12px"><a class="ui-btn ui-btn--outline ui-btn--sm" href="${esc(lien)}" target="_blank" rel="noopener">Voir la page numérisée${icone("externe")}</a></p>` : ""}
              </div>`
        }
        ${
          m.objets.length
            ? `<div class="ui-card"><div class="ui-card__header"><h2 class="ui-card__title">Objets de référence</h2></div><ul class="liste">${m.objets
                .map((o) => `<li><a href="${esc(o.url)}" target="_blank" rel="noopener">${esc(o.titre)}</a> <span class="cite">${esc(o.musee)}</span></li>`)
                .join("")}</ul></div>`
            : ""
        }
        ${
          alerte
            ? `<div class="ui-alert alerte-usage" role="note">${icone("info")}<div class="ui-alert__title">${esc(alerte.titre)}</div><div class="ui-alert__description">${esc(alerte.texte)} <a href="#/reperes">Repères</a></div></div>`
            : ""
        }
        ${
          v.length
            ? `<div class="ui-card"><div class="ui-card__header"><h2 class="ui-card__title">Voisins ${esc(aire.lieu)}</h2><p class="ui-card__description">Même planche ou même type, dans la même aire.</p></div>
              <div class="voisins">${v.map((x) => `<a href="#/motif/${encodeURIComponent(x.id)}"><span class="v">${svgMotif(x, 'aria-hidden="true"', "photo")}</span><span class="n">${esc(x.nom)}</span></a>`).join("")}</div></div>`
            : ""
        }
        ${perso ? "" : `<p class="petit"><a href="${esc(lienSignalement(m))}" target="_blank" rel="noopener">${icone("drapeau")} Signaler une erreur sur ce motif</a></p>`}
      </div>
    </div>`;
}

let courant: Motif | null = null;
/** Arrête le suivi des balayages et des flèches de la fiche affichée. */
let arreterBalayage: (() => void) | null = null;

export const vueMotif: Vue = {
  async afficher(section, params, requete) {
    const m = motif(params[0] ?? "");
    courant = m ?? null;
    arreterBalayage?.();
    arreterBalayage = null;
    if (!m) {
      section.innerHTML = `<a class="ui-btn ui-btn--link retour" href="#/catalogue">${icone("retour")}Catalogue</a><h1 id="t-motif">Motif introuvable</h1><p class="ui-note" style="margin-top:8px">Ce motif n’existe pas ou plus dans Motifs (un motif retiré à la demande d’une communauté ne revient pas).</p>`;
      return;
    }
    section.innerHTML = contenu(m);
    const planche = section.querySelector<HTMLElement>("#planche")!;
    const z = zoomable(planche, planche.querySelector("svg")!);
    // Variantes d’une entrée (spec 028) : flèches et glissement rapide d’un doigt sur l’image (les touches ← → passent d’une fiche à l’autre) ; l’historique ne s’allonge pas.
    const allerVariante = (sens: "precedente" | "suivante") => {
      const id = planche.querySelector<HTMLElement>(`.variante-nav.${sens}`)?.dataset.variante;
      if (id) location.replace(`#/motif/${encodeURIComponent(id)}`);
    };
    planche.querySelector(".variante-nav.precedente")?.addEventListener("click", () => allerVariante("precedente"));
    planche.querySelector(".variante-nav.suivante")?.addEventListener("click", () => allerVariante("suivante"));
    if (planche.querySelector("[data-variante]")) {
      let depart: { x: number; y: number; t: number; n: number } | null = null;
      let doigts = 0;
      planche.addEventListener("pointerdown", (e) => {
        if ((e.target as Element).closest("button")) return;
        doigts++;
        depart = doigts === 1 ? { x: e.clientX, y: e.clientY, t: e.timeStamp, n: 1 } : null;
      });
      const fin = (e: PointerEvent) => {
        doigts = Math.max(0, doigts - 1);
        if (!depart || e.type !== "pointerup") return (depart = null);
        const dx = e.clientX - depart.x;
        const dy = e.clientY - depart.y;
        if (e.timeStamp - depart.t < 600 && Math.abs(dx) > 70 && Math.abs(dy) < 50) allerVariante(dx < 0 ? "suivante" : "precedente");
        depart = null;
      };
      planche.addEventListener("pointerup", fin);
      planche.addEventListener("pointercancel", fin);
    }
    // Fiche précédente ou suivante de la liste d’où l’on vient : boutons, flèches du clavier, balayage d’un doigt.
    // location.replace : « Retour » ramène à la liste, pas à la fiche d’avant.
    const allerFiche = (sens: -1 | 1): boolean => {
      const id = section.querySelector<HTMLElement>(`[data-fiche="${sens < 0 ? "precedent" : "suivant"}"]`)?.dataset.cible;
      if (!id) return false;
      location.replace(`#/motif/${encodeURIComponent(id)}`);
      return true;
    };
    section.querySelectorAll<HTMLElement>("[data-fiche]").forEach((b) => b.addEventListener("click", () => allerFiche(b.dataset.fiche === "precedent" ? -1 : 1)));
    arreterBalayage = suivreBalayage(section, { aller: allerFiche, arrivee: ".fiche" });
    planche.querySelectorAll<HTMLButtonElement>("[data-zoom]").forEach((b) =>
      b.addEventListener("click", () => (b.dataset.zoom === "plus" ? z.zoomer(1.4) : b.dataset.zoom === "moins" ? z.zoomer(1 / 1.4) : z.reinitialiser())),
    );
    section.querySelector("#vers-frise")!.addEventListener("click", () => {
      if (!courant) return;
      if (ajouterALaFrise(courant.id)) naviguer("#/atelier");
      else annoncer(`La frise compte déjà ${MAX_SEQUENCE} motifs : retirez-en un dans l’atelier.`);
    });
    section.querySelector("#vers-carnet")!.addEventListener("click", () => courant && void ajouterAuCarnet("motif", courant.id));
    // Sculpture photographiée (spec 020) : photographie ou contour, même cadrage et même zoom.
    section.querySelector("#affichage")?.addEventListener("click", (e) => {
      const choix = (e.target as Element).closest<HTMLElement>("[data-affichage]");
      if (!choix || !courant) return;
      const photo = choix.dataset.affichage === "photo";
      planche.classList.toggle("vue-photo", photo);
      section.querySelectorAll("[data-affichage]").forEach((b) => b.setAttribute("aria-checked", String(b === choix)));
      planche.querySelector("svg")!.setAttribute("aria-label", photo ? legendeImage(courant) : `Contour de ${courant.nom}`);
    });
    if (requete.get("trace") === "1" && m.ordreTrace) {
      const { animerTrace } = await import("./trace-anime");
      animerTrace(section, m);
    }
  },
  quitter() {
    arreterBalayage?.();
    arreterBalayage = null;
  },
};
