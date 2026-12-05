// Remplit une grille par lots (spec 022) : le premier tout de suite, les suivants quand la dernière carte approche de
// l’écran. Les images ne changent pas ; seules les cartes loin de l’écran attendent.

import { lotSuivant, TAILLE_LOT } from "../coeur/lots";

const observateurs = new WeakMap<Element, IntersectionObserver>();

/**
 * Remplace le contenu de `conteneur` par les éléments rendus, lot par lot. Un nouvel appel sur le même conteneur
 * (filtre changé) repart du premier lot. `racine` : l’élément qui défile, s’il n’est pas la page.
 */
export function remplirParLots<T>(conteneur: Element, elements: readonly T[], rendre: (e: T) => string, racine: Element | null = null): void {
  observateurs.get(conteneur)?.disconnect();
  observateurs.delete(conteneur);
  let affiches = 0;
  const ajouter = () => {
    const [debut, fin] = lotSuivant(elements.length, affiches, TAILLE_LOT);
    conteneur.insertAdjacentHTML("beforeend", elements.slice(debut, fin).map(rendre).join(""));
    affiches = fin;
  };
  conteneur.innerHTML = "";
  if (typeof IntersectionObserver === "undefined") {
    conteneur.innerHTML = elements.map(rendre).join("");
    return;
  }
  ajouter();
  if (affiches >= elements.length) return;
  const obs = new IntersectionObserver(
    (entrees) => {
      if (!entrees.some((e) => e.isIntersecting)) return;
      obs.disconnect();
      ajouter();
      if (affiches < elements.length && conteneur.lastElementChild) obs.observe(conteneur.lastElementChild);
      else observateurs.delete(conteneur);
    },
    { root: racine, rootMargin: "0px 0px 1600px 0px" },
  );
  if (conteneur.lastElementChild) obs.observe(conteneur.lastElementChild);
  observateurs.set(conteneur, obs);
}
