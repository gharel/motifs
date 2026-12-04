import type { Vue } from "./vue";

export const vueApercu: Vue = {
  afficher(section) {
    section.innerHTML = `<h1 id="t-apercu">À venir</h1>`;
  },
};
