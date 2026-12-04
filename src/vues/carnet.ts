import type { Vue } from "./vue";

export const vueCarnet: Vue = { afficher(s) { s.innerHTML = `<h1 id="t-carnet">À venir</h1>`; } };
export const vuePiece: Vue = { afficher(s) { s.innerHTML = `<h1 id="t-piece">À venir</h1>`; } };
export async function ajouterAuCarnet(_type: "motif" | "frise", _id: string): Promise<void> {}
