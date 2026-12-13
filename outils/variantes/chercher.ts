// Recherche de variantes par la forme (spec 029) : pour chaque motif donné, les plus proches du corpus
// (et du contenu privé si MOTIFS_MOT_DE_PASSE est fourni ; rien n’est écrit en clair).
// Usage (Node 24) :
//   node outils/variantes/chercher.ts motif.svg sauvegarde.motifs.json [--planche planche.html] [-k 5] [--aire nouvelle-caledonie] [--droit]
//   (--droit : dessin d’aplomb, pas de quart de tour)
//   node outils/variantes/chercher.ts --mesurer [-k 5]   (rappel sur les entrées à variantes du corpus)
// Une suggestion par entrée (la variante la plus proche) ; l’utilisateur décide toujours.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { aplatir, analyser } from "../../src/coeur/chemin.ts";
import { dechiffrer } from "../../src/coeur/prive.ts";
import { empreinteTrace, plusProches, type Candidat, type Empreinte } from "../../src/coeur/similarite.ts";

interface Trace {
  viewBox: string;
  d: string;
  remplissage: "evenodd" | "nonzero";
}
interface Fiche {
  sansNom?: boolean;
  id: string;
  nom: string;
  aire: string;
  trace: Trace;
  personnel?: boolean;
}

const racine = new URL("../../", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const args = process.argv.slice(2);
const option = (nom: string) => {
  const i = args.indexOf(nom);
  if (i < 0) return undefined;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const mesurer = args.includes("--mesurer");
if (mesurer) args.splice(args.indexOf("--mesurer"), 1);
const planche = option("--planche");
const k = Number(option("-k") ?? 5);
const aire = option("--aire");
const droit = args.includes("--droit");
if (droit) args.splice(args.indexOf("--droit"), 1);

const empreinte = (t: Trace): Empreinte => empreinteTrace(aplatir(analyser(t.d), 0.5), t.remplissage);

// Corpus, puis contenu privé.
const dossier = join(racine, "src/donnees");
const references: Fiche[] = [];
for (const f of readdirSync(dossier)) {
  if (!f.endsWith(".json")) continue;
  const x = JSON.parse(readFileSync(join(dossier, f), "utf8"));
  if (Array.isArray(x)) for (const m of x) if (m?.trace?.d) references.push(m);
}
const motDePasse = process.env.MOTIFS_MOT_DE_PASSE;
if (motDePasse) {
  const prive = (await dechiffrer(new Uint8Array(readFileSync(join(racine, "public/prive/patutiki.bin"))), motDePasse)) as { mesMotifs: Fiche[] };
  references.push(...prive.mesMotifs);
}
const parId = new Map(references.map((m) => [m.id, m]));
console.error(`${references.length} motifs de référence${motDePasse ? " (contenu privé compris)" : ""} ; calcul des empreintes…`);
const candidats: Candidat[] = references.map((m) => ({ id: m.id, empreinte: empreinte(m.trace) }));

const normaliser = (t: string) => t.normalize("NFD").replace(/[̀-ͯʻʼ‘’'`´\s-]/g, "").toLowerCase();
const cle = (m: Fiche) => (m.personnel ? m.id.replace(/-d\d+$/, "") : `${m.aire}:${normaliser(m.nom.replace(/\s*\(\d+\)$/, ""))}`);

const entree = (id: string) => cle(parId.get(id)!);

if (mesurer) {
  const groupes = new Map<string, Fiche[]>();
  for (const m of references) groupes.set(cle(m), [...(groupes.get(cle(m)) ?? []), m]);
  let total = 0, trouves = 0;
  for (const c of candidats) {
    const m = parId.get(c.id)!;
    // Les titres descriptifs identiques (« Peigne en bois ») ne disent pas que les dessins se ressemblent.
    if (m.sansNom || (groupes.get(cle(m))?.length ?? 0) < 2) continue;
    total++;
    const proches = plusProches(c.empreinte, candidats.filter((x) => x.id !== c.id), k, entree, { rotations: !droit });
    if (proches.some((p) => cle(parId.get(p.id)!) === cle(m))) trouves++;
  }
  console.log(`Rappel à ${k} : ${trouves} / ${total} motifs (${((100 * trouves) / total).toFixed(0)} %) retrouvent une autre variante de leur entrée.`);
  process.exit(0);
}

// Motifs à chercher : SVG (tous les chemins) ou sauvegarde .motifs.json.
const cibles: Fiche[] = [];
for (const f of args) {
  const texte = readFileSync(f, "utf8");
  if (f.endsWith(".json")) {
    for (const m of (JSON.parse(texte).mesMotifs ?? []) as Fiche[]) if (m?.trace?.d) cibles.push(m);
  } else {
    const viewBox = /viewBox="([^"]+)"/.exec(texte)?.[1] ?? "0 0 100 100";
    const d = [...texte.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((x) => x[1]).join(" ");
    const regle = /fill-rule="nonzero"/.test(texte) ? "nonzero" : "evenodd";
    cibles.push({ id: basename(f), nom: basename(f), aire: "", trace: { viewBox, d, remplissage: regle } });
  }
}
if (!cibles.length) throw new Error("Rien à chercher : donnez des fichiers .svg ou .motifs.json, ou --mesurer.");

const ciblesIds = new Set(cibles.map((c) => c.id));
const resultats = cibles.map((c) => ({ cible: c, proches: plusProches(empreinte(c.trace), candidats.filter((x) => x.id !== c.id && (!aire || parId.get(x.id)!.aire === aire) && !ciblesIds.has(x.id)), k, entree, { rotations: !droit }) }));
for (const { cible, proches } of resultats) {
  console.log(`\n${cible.nom} (${cible.id})`);
  for (const p of proches) {
    const m = parId.get(p.id)!;
    console.log(`  ${(p.score * 100).toFixed(0).padStart(3)} %  ${m.nom} · ${m.aire} · ${m.id}`);
  }
}

if (planche) {
  const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const svg = (t: Trace) => `<svg viewBox="${t.viewBox}"><path fill-rule="${t.remplissage}" d="${t.d}"/></svg>`;
  const carte = (m: Fiche, legende: string) => `<figure>${svg(m.trace)}<figcaption>${esc(legende)}</figcaption></figure>`;
  const lignes = resultats
    .map(({ cible, proches }) => `<section>${carte(cible, `À ranger : ${cible.nom}`)}${proches.map((p) => { const m = parId.get(p.id)!; return carte(m, `${(p.score * 100).toFixed(0)} % · ${m.nom} · ${m.aire}`); }).join("")}</section>`)
    .join("");
  writeFileSync(planche, `<!doctype html><meta charset="utf-8"><title>Variantes proches</title><style>body{font:14px system-ui;margin:16px}section{display:flex;gap:12px;margin-bottom:16px;padding-bottom:16px;border-bottom:1px solid #ccc}figure{margin:0;width:160px}svg{width:160px;height:120px;background:#faf8f4;border-radius:8px}figure:first-child svg{outline:2px solid #6b4f37}</style>${lignes}`);
  console.error(`Planche : ${planche} (contient des tracés privés si le mot de passe a été donné : à garder hors du dépôt).`);
}
