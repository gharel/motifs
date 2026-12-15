// Lisse les tracés pixellisés du corpus (marches d’escalier du vectoriseur), en place.
// Usage : npx tsx outils/releves/lisser.ts src/donnees/<aire>.json …   (rejouer.py l’appelle après chaque aire)
import { readFileSync, writeFileSync } from "node:fs";
import { LISSAGE_CORPUS, lisserTrace } from "../../src/coeur/lissage";

let total = 0;
for (const f of process.argv.slice(2)) {
  const motifs = JSON.parse(readFileSync(f, "utf8"));
  if (!Array.isArray(motifs)) continue;
  let n = 0;
  for (const m of motifs) {
    if (!m?.trace?.d) continue;
    const r = lisserTrace(m.trace.d, m.trace.viewBox, LISSAGE_CORPUS);
    if (r.lisse) {
      m.trace.d = r.d;
      n++;
    }
  }
  if (n) writeFileSync(f, JSON.stringify(motifs, null, 2) + "\n");
  total += n;
}
console.log(`${total} tracé(s) lissé(s)`);
