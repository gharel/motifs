import type { Vue } from "./vue";

export const vueEssences: Vue = {
  afficher(section) {
    section.innerHTML = `<h1 id="t-essences">À venir</h1>`;
  },
};
