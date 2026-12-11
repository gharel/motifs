// Chiffre le contenu privé (spec 027, ADR 0007) à partir d’une sauvegarde `.motifs.json` (gardée hors du dépôt).
// Usage (Node 24) : MOTIFS_MOT_DE_PASSE=… node outils/prive/chiffrer.ts <sauvegarde.motifs.json> public/prive/patutiki.bin
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { chiffrer, dechiffrer, PREFIXE_PATUTIKI } from "../../src/coeur/prive.ts";

const [, , entree, sortie] = process.argv;
const motDePasse = process.env.MOTIFS_MOT_DE_PASSE ?? "";
if (!entree || !sortie) throw new Error("Usage : node outils/prive/chiffrer.ts <sauvegarde.motifs.json> <sortie.bin>");
if (motDePasse.length < 20) throw new Error("MOTIFS_MOT_DE_PASSE manque ou fait moins de 20 caractères.");
const sauvegarde = JSON.parse(readFileSync(entree, "utf8")) as { application?: string; mesMotifs?: { id: string; usage: string }[] };
if (sauvegarde.application !== "motifs" || !Array.isArray(sauvegarde.mesMotifs)) throw new Error("Ce n’est pas une sauvegarde de Motifs.");
const motifs = sauvegarde.mesMotifs;
for (const m of motifs) if (!m.id.startsWith(PREFIXE_PATUTIKI) || m.usage !== "personnel") throw new Error(`Motif inattendu : ${m.id}`);
const octets = await chiffrer({ mesMotifs: motifs }, motDePasse);
const relu = (await dechiffrer(octets, motDePasse)) as { mesMotifs: unknown[] };
if (relu.mesMotifs.length !== motifs.length) throw new Error("Relecture incomplète.");
mkdirSync(dirname(sortie), { recursive: true });
writeFileSync(sortie, octets);
console.log(`${motifs.length} motifs chiffrés dans ${sortie} (${(octets.length / 1e6).toFixed(1)} Mo).`);
