// Boîte « Composer au hasard » (frise et pièce de tatouage) : l’utilisateur choisit dans quels motifs tirer.

import type { Candidat } from "../coeur/hasard";
import { AIRES, tous, vbDe } from "../corpus";
import { dialogue, esc, icone } from "../outils";
import { ecrireReglage, reglage } from "../stockage";
import type { AireOuAutre, Motif } from "../types";

const MINIMUM = 6;

/** Réserves proposées : chaque aire qui a assez de motifs, Mes motifs, ou tout. */
function reserves(): { cle: string; nom: string; motifs: Motif[] }[] {
  const liste = tous();
  const parAire = new Map<AireOuAutre, Motif[]>();
  for (const m of liste) if (!("personnel" in m)) parAire.set(m.aire, [...(parAire.get(m.aire) ?? []), m]);
  const mes = liste.filter((m) => "personnel" in m);
  return [
    ...[...parAire].filter(([, ms]) => ms.length >= MINIMUM).map(([a, ms]) => ({ cle: a as string, nom: `${AIRES[a].nom} (${ms.length})`, motifs: ms })),
    ...(mes.length >= MINIMUM ? [{ cle: "mes", nom: `Mes motifs (${mes.length})`, motifs: mes }] : []),
    { cle: "tout", nom: `Toutes les aires (${liste.length})`, motifs: liste },
  ];
}

/**
 * Demande la réserve de motifs, puis rend les candidats et une graine nouvelle à chaque tirage.
 * `defaut` : l’aire de la composition en cours, si elle en a une.
 */
export async function demanderHasard(quoi: "frise" | "tatouage", defaut?: string): Promise<{ reserve: Candidat[]; graine: number; nom: string } | null> {
  const choix = reserves();
  const memo = reglage<string>("hasard-reserve", "");
  const sel = choix.find((c) => c.cle === memo)?.cle ?? choix.find((c) => c.cle === defaut)?.cle ?? choix.find((c) => c.cle === "marquises")?.cle ?? choix[0].cle;
  let cle = sel;
  const r = await dialogue(
    `<h2>Composer au hasard</h2>
     <p class="ui-note">${quoi === "frise" ? "Une frise est tirée au hasard : motifs, symétrie et filets. La frise en cours est remplacée." : "Une pièce est tirée au hasard sur la zone en cours : bandes qui font le tour et panneaux. Ctrl+Z revient à la pièce d’avant."} Relancez autant que vous voulez.</p>
     <label class="ui-field"><span class="ui-label">Motifs tirés dans</span><select class="ui-select" id="hasard-reserve">${choix.map((c) => `<option value="${esc(c.cle)}"${c.cle === sel ? " selected" : ""}>${esc(c.nom)}</option>`).join("")}</select></label>
     <div class="rangee fin"><button class="ui-btn ui-btn--outline" value="">Annuler</button><button class="ui-btn" value="ok">${icone("hasard")}Composer</button></div>`,
    (d) => {
      const s = d.querySelector<HTMLSelectElement>("#hasard-reserve")!;
      s.addEventListener("change", () => (cle = s.value));
    },
  );
  if (r !== "ok") return null;
  ecrireReglage("hasard-reserve", cle);
  const c = choix.find((x) => x.cle === cle) ?? choix[0];
  return { reserve: c.motifs.map((m) => ({ id: m.id, vb: vbDe(m), type: m.type, techniques: m.techniques })), graine: (Math.random() * 2 ** 32) >>> 0, nom: c.nom.replace(/ \(\d+\)$/, "") };
}
