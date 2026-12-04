import type { Vue } from "./vue";

export const vueMesMotifs: Vue = { afficher(s) { s.innerHTML = `<h1 id="t-mes-motifs">À venir</h1>`; } };
export const vueImport: Vue = { afficher(s) { s.innerHTML = `<h1 id="t-import">À venir</h1>`; } };
