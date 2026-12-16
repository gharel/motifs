// Exécute un traitement du contenu privé pour boucle.ts, dans un processus qui ne connaît pas le mot de passe.
// Reçoit les motifs par message, rend le contenu modifié (contrôlé) ou rien si le traitement ne fait que lire.
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";

// Les modules de src/ s’importent sans extension : on essaie « .ts ».
registerHooks({
  resolve(cible, contexte, suite) {
    try {
      return suite(cible, contexte);
    } catch (e) {
      if (/^(\.|file:)/.test(cible) && !/\.\w+$/.test(cible)) return suite(`${cible}.ts`, contexte);
      throw e;
    }
  },
});

type Contenu = { mesMotifs: { id: string; usage: string; trace?: { viewBox?: string; d?: string; remplissage?: string } }[] };

process.once("message", async (contenu: Contenu) => {
  let reponse: { contenu?: Contenu; erreur?: string };
  try {
    const avant = contenu.mesMotifs.length;
    const { estPrive } = await import("../../src/coeur/prive.ts");
    const module = await import(pathToFileURL(process.argv[2]!).href);
    const rendu = (await module.default(contenu)) as Contenu | undefined;
    if (rendu) {
      if (!Array.isArray(rendu.mesMotifs)) throw new Error("Le traitement ne rend pas de mesMotifs.");
      for (const m of rendu.mesMotifs) if (!estPrive(m.id) || m.usage !== "personnel") throw new Error(`Motif inattendu : ${m.id}.`);
      // Sans règle de remplissage, les blancs intérieurs d’un tracé se bouchent : le motif devient un pavé noir.
      for (const m of rendu.mesMotifs) if (!m.trace?.d || !m.trace.viewBox || !["evenodd", "nonzero"].includes(m.trace.remplissage ?? "")) throw new Error(`Tracé incomplet (d, viewBox ou remplissage) : ${m.id}.`);
      if (new Set(rendu.mesMotifs.map((m) => m.id)).size !== rendu.mesMotifs.length) throw new Error("Identifiants en double.");
      if (rendu.mesMotifs.length < avant && !module.retraits) throw new Error(`Il manque ${avant - rendu.mesMotifs.length} motif(s) ; exporter « retraits = true » si c’est voulu.`);
    }
    reponse = { contenu: rendu };
  } catch (e) {
    reponse = { erreur: e instanceof Error ? e.message : String(e) };
  }
  process.send!(reponse, () => process.exit(0));
});
