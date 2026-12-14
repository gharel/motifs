// Petits éléments d’interface de l’atelier : choix exclusifs, champs à unité, étapes repliables (spec 032).

import { esc, icone } from "../outils";

export const radio = (nom: string, valeurs: [string, string][], courant: string, etiquette: string): string =>
  `<div class="ui-tabs" role="radiogroup" aria-label="${esc(etiquette)}" data-radio="${nom}">${valeurs
    .map(([v, l]) => `<button class="ui-tabs__trigger" type="button" role="radio" aria-checked="${v === courant}" data-v="${v}">${esc(l)}</button>`)
    .join("")}</div>`;

export const champ = (id: string, libelle: string, valeur: number, unite = "mm", attrs = 'min="0" step="0.5"'): string =>
  `<label class="ui-field"><span class="ui-label">${esc(libelle)}</span><span class="unite"><input class="ui-input" id="${id}" type="number" inputmode="decimal" ${attrs} value="${Math.round(valeur * 100) / 100}" /><span>${unite}</span></span></label>`;

/** Une étape : titre numéroté qui replie ou rouvre, et sa ligne de résumé. Inactive, elle dit ce qui manque. */
export function etape(n: number, nom: string, resume: string, corps: string, active = true, ouverte = true): string {
  const tete = `<span class="etape__num" aria-hidden="true">${n}</span><span class="etape__texte"><span class="etape__nom">${esc(nom)}</span><span class="etape__resume" id="resume-${n}">${esc(resume)}</span></span>`;
  if (!active) return `<section class="ui-card etape etape--inactive" aria-labelledby="et-${n}"><h2 class="etape__titre"><span class="etape__bascule" id="et-${n}">${tete}</span></h2></section>`;
  return `<section class="ui-card etape" aria-labelledby="et-${n}">
    <h2 class="etape__titre"><button class="etape__bascule" type="button" id="et-${n}" data-etape="${n}" aria-expanded="${ouverte}" aria-controls="corps-${n}">${tete}${icone("droite", "icone etape__chevron")}</button></h2>
    <div class="etape__corps champs" id="corps-${n}"${ouverte ? "" : " hidden"}>${corps}</div></section>`;
}
