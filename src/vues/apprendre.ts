// Apprendre les noms (proposition 016) : cartes à retourner par aire, boîtes de Leitner, progrès sur l’appareil.

import { aReviser, jour, repondre, type EtatCarte } from "../coeur/divers";
import { AIRES, CORPUS, citationCourte, ileDistincte, ORDRE_AIRES, referenceReleve, svgMotif } from "../corpus";
import { dateCourte, esc, FINE, icone, pluriel } from "../outils";
import { ecrireReglage, reglage } from "../stockage";
import type { Aire, Motif } from "../types";
import type { Vue } from "./vue";

let section: HTMLElement;
let aire: Aire = "marquises";
let file: string[] = [];
let retournee = false;
let vues = 0;

const etats = (): Record<string, EtatCarte> => reglage<Record<string, EtatCarte>>("apprendre", {});
const aujourdhui = () => jour(new Date());
// Seuls les motifs nommés par leur source se prêtent à l’apprentissage des noms.
const motifsDe = (a: Aire): Motif[] => CORPUS.filter((m) => m.aire === a && !m.sansNom);

function bilan(a: Aire): string {
  const e = etats();
  const ids = motifsDe(a).map((m) => m.id);
  const parBoite = [1, 2, 3, 4, 5].map((b) => ids.filter((id) => e[id]?.boite === b).length);
  const nouvelles = ids.filter((id) => !e[id]).length;
  return `<div class="boites" aria-label="Progrès">${parBoite.map((n, i) => `<div><span class="ui-note">Boîte ${i + 1}</span><strong>${n}</strong></div>`).join("")}<div><span class="ui-note">Jamais vues</span><strong>${nouvelles}</strong></div></div>`;
}

function carte(): string {
  const id = file[0];
  const m = CORPUS.find((x) => x.id === id);
  if (!m) {
    const e = etats();
    const prochaines = motifsDe(aire).map((x) => e[x.id]?.prochaine).filter((d): d is string => !!d && d > aujourdhui()).sort();
    return `<div class="ui-card pile carte-apprendre"><h2>${vues ? "Séance terminée" : "Rien à revoir aujourd’hui"}</h2>
      <p>${vues ? `${pluriel(vues, "carte")} revue${vues > 1 ? "s" : ""}. ` : ""}${prochaines.length ? `Prochaine révision : ${dateCourte(prochaines[0])}.` : "Toutes les cartes sont vues."}</p>
      <div class="rangee"><button class="ui-btn ui-btn--outline" type="button" id="encore">Revoir quand même 10 cartes</button></div></div>`;
  }
  const trad = m.dires.filter((d) => d.nature === "traduction");
  return `<div class="ui-card pile carte-apprendre">
    <p class="ui-note">${pluriel(file.length, "carte")} pour aujourd’hui</p>
    <div class="recto">${svgMotif(m, `role="img" aria-label="Motif à nommer"`, "photo")}</div>
    ${
      retournee
        ? `<div class="verso pile-serree" aria-live="polite"><h2>${esc(m.nom)}${m.graphieActuelle ? ` <span class="ui-note">(${esc(m.graphieActuelle)})</span>` : ""}</h2>
            ${trad.length ? trad.map((d) => `<p>« ${esc(d.texte)} »<span class="ui-note"> · ${esc(citationCourte(d.source))}${d.page ? `, p. ${esc(d.page)}` : ""}</span></p>`).join("") : `<p class="ui-note">Sens non documenté</p>`}
            <p class="ui-note">${esc(referenceReleve(m))}${ileDistincte(m) ? ` · ${esc(ileDistincte(m)!)}` : ""} · <a href="#/motif/${encodeURIComponent(m.id)}">fiche</a></p></div>
           <div class="rangee"><button class="ui-btn ui-btn--outline" type="button" data-su="0">À revoir</button><button class="ui-btn" type="button" data-su="1">${icone("coche")}Je savais</button></div>`
        : `<div class="rangee"><button class="ui-btn" type="button" id="retourner">${icone("tourner")}Retourner la carte</button></div>`
    }
  </div>`;
}

function dessiner(focus = false) {
  const zone = section.querySelector("#zone-carte")!;
  zone.innerHTML = carte();
  section.querySelector("#bilan")!.innerHTML = bilan(aire);
  if (focus) zone.querySelector<HTMLElement>("button")?.focus();
}

function preparerFile(forcer = false) {
  const ids = motifsDe(aire).map((m) => m.id);
  file = forcer ? [...ids].sort(() => Math.random() - 0.5).slice(0, 10) : aReviser(ids, etats(), aujourdhui(), 10);
  retournee = false;
  vues = 0;
}

export const vueApprendre: Vue = {
  afficher(s, params) {
    section = s;
    const presentes = ORDRE_AIRES.filter((a) => motifsDe(a).length);
    aire = presentes.includes(params[0] as Aire) ? (params[0] as Aire) : (presentes[0] ?? "marquises");
    preparerFile();
    section.innerHTML = `
      <a class="ui-btn ui-btn--link retour" href="#/catalogue">${icone("retour")}Catalogue</a>
      <div class="tete-vue"><div><h1 id="t-apprendre">Apprendre les noms</h1><p class="ui-note">Le motif d’abord, puis son nom et sa traduction telle que la source la donne. Les cartes sues reviennent de plus en plus tard (1, 3, 7, puis 16 jours).</p></div></div>
      <div class="filtres defilant" role="group" aria-label="Aire">${presentes.map((a) => `<a class="puce" href="#/apprendre/${a}"${a === aire ? ' aria-current="page"' : ""}><span class="pastille-aire" style="background:${AIRES[a].couleur}"></span>${AIRES[a].nom} (${motifsDe(a).length})</a>`).join("")}</div>
      ${presentes.length < ORDRE_AIRES.length ? `<p class="ui-note" style="margin-top:8px">${ORDRE_AIRES.filter((a) => !presentes.includes(a)).map((a) => AIRES[a].nom).join(", ")}${FINE}: aucun motif nommé par sa source pour l’instant, donc pas de carte.</p>` : ""}
      <div class="apprendre">
        <div id="zone-carte"></div>
        <div class="ui-card pile"><h2>Progrès ${esc(AIRES[aire].lieu)}</h2><div id="bilan"></div><p class="ui-note">Gardé sur cet appareil, inclus dans la sauvegarde.</p></div>
      </div>`;
    dessiner();
    section.onclick = (e) => {
      const b = (e.target as Element).closest<HTMLElement>("button");
      if (!b) return;
      if (b.id === "retourner") {
        retournee = true;
        dessiner(true);
      } else if (b.id === "encore") {
        preparerFile(true);
        dessiner(true);
      } else if (b.dataset.su) {
        const id = file.shift()!;
        const su = b.dataset.su === "1";
        const tous = etats();
        tous[id] = repondre(tous[id], su, aujourdhui());
        ecrireReglage("apprendre", tous);
        if (!su) file.push(id); // revue encore dans la séance
        vues++;
        retournee = false;
        dessiner(true);
      }
    };
  },
};
