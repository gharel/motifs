import type { Vue } from "./vue";

export const vuePlanches: Vue = {
  afficher(section) {
    section.innerHTML = `<h1 id="t-planches">À venir</h1>`;
  },
};
