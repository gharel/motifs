// Boîte de choix d’un motif (catalogue et Mes motifs), commune à la frise et à la pièce de tatouage.

import { normaliser } from "../coeur/recherche";
import { AIRES, motif, svgMotif, tous, traduction } from "../corpus";
import { dialogue, esc, icone } from "../outils";
import type { Motif } from "../types";
import { remplirParLots } from "./lots";

export async function choisirUnMotif(titre = "Ajouter un motif"): Promise<string | null> {
  const liste = tous();
  const bouton = (m: Motif) => `<button type="submit" value="${esc(m.id)}"><span class="v">${svgMotif(m)}</span>${esc(m.nom)}<span class="cite">${esc(AIRES[m.aire].nom)}</span></button>`;
  // Tous les motifs, par lots dans la boîte qui défile (spec 022).
  const remplir = (d: Element, q: string) => {
    const g = d.querySelector("#choix-grille")!;
    remplirParLots(g, liste.filter((m) => !q || normaliser(`${m.nom} ${traduction(m) ?? ""} ${m.ile ?? ""} ${AIRES[m.aire].nom}`).includes(normaliser(q))), bouton, g);
  };
  const id = await dialogue(
    `<h2>${esc(titre)}</h2>
     <label class="recherche"><span class="sr-only">Rechercher</span>${icone("recherche")}<input class="ui-input" type="search" id="choix-q" placeholder="Nom, traduction, aire…" /></label>
     <div class="choix-motifs" id="choix-grille"></div>
     <div class="rangee fin"><button class="ui-btn ui-btn--outline" value="">Annuler</button></div>`,
    (d) => {
      const q = d.querySelector<HTMLInputElement>("#choix-q")!;
      remplir(d, "");
      q.addEventListener("input", () => remplir(d, q.value));
      q.addEventListener("keydown", (ev) => ev.key === "Enter" && ev.preventDefault());
    },
  );
  return id && motif(id) ? id : null;
}
