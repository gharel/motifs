// Frise décorative (spec 025) : de vrais motifs du corpus, un par aire, chacun dans la couleur de son aire.
// Purement décorative : cachée aux lecteurs d’écran, jamais un lien.

import { AIRES, motifsDeFrise, svgMotif } from "../corpus";

export function friseDeco(classe = "", nombre?: number): string {
  const motifs = motifsDeFrise(nombre);
  return `<div class="frise-deco ${classe}" aria-hidden="true">${motifs
    .map((m) => `<span style="--aire:${AIRES[m.aire].couleur}">${svgMotif(m, 'focusable="false"')}</span>`)
    .join("")}</div>`;
}
