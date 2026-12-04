import type { Vue } from "./vue";

export const vueApprendre: Vue = {
  afficher(section) {
    section.innerHTML = `<h1 id="t-apprendre">À venir</h1>`;
  },
};
