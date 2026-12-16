// Boucle du contenu privé (spec 027) : garde le mot de passe en mémoire et exécute les traitements déposés dans un dossier.
// Lancement : & outils\prive\boucle.ps1 (options : --paquet <fichier.bin> --travaux <dossier>).
// Un traitement est un fichier .ts ou .mts : export default async (contenu) => contenu modifié, ou rien pour une simple lecture.
// Il tourne dans un processus à part (executer.ts) qui reçoit les motifs en clair par la mémoire, jamais le mot de passe.
import { fork } from "node:child_process";
import { appendFileSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { chiffrer, dechiffrer, MotDePasseIncorrect } from "../../src/coeur/prive.ts";

type Contenu = { mesMotifs: unknown[] };
type Reponse = { contenu?: Contenu; erreur?: string };

const racine = resolve(import.meta.dirname, "../..");
const { values } = parseArgs({ options: { paquet: { type: "string" }, travaux: { type: "string" } } });
const paquet = resolve(values.paquet ?? join(racine, "public/prive/patutiki.bin"));
const travaux = resolve(values.travaux ?? join(racine, ".prive-travaux"));
const faits = join(travaux, "faits");
const etat = join(travaux, "boucle.json");

const motDePasse = process.env.MOTIFS_MOT_DE_PASSE ?? "";
delete process.env.MOTIFS_MOT_DE_PASSE; // les processus lancés ensuite n’en héritent pas

const ouvrir = async () => (await dechiffrer(new Uint8Array(readFileSync(paquet)), motDePasse)) as Contenu;

function executer(fichier: string, contenu: Contenu, noter: (texte: string) => void): Promise<Reponse> {
  return new Promise((fin) => {
    const enfant = fork(join(import.meta.dirname, "executer.ts"), [fichier], { silent: true });
    let reponse: Reponse | undefined;
    enfant.stdout?.on("data", (d) => noter(String(d)));
    enfant.stderr?.on("data", (d) => noter(String(d)));
    enfant.on("message", (m) => (reponse = m as Reponse));
    enfant.on("error", (e) => fin({ erreur: e.message }));
    enfant.on("close", (code) => fin(reponse ?? { erreur: `Le traitement s’est arrêté sans réponse (code ${code}).` }));
    enfant.send(contenu, () => {});
  });
}

async function traiter(nom: string): Promise<void> {
  // Sorti de la file avant d’être lancé : un traitement ne part jamais deux fois.
  const base = `${new Date().toISOString().slice(0, 19).replace(/\D/g, "")}-${nom}`;
  const fichier = join(faits, base);
  const journal = `${fichier}.log`;
  const noter = (texte: string) => {
    process.stdout.write(texte);
    appendFileSync(journal, texte);
  };
  renameSync(join(travaux, nom), fichier);
  noter(`Traitement ${nom}\n`);
  try {
    const contenu = await ouvrir();
    const { contenu: rendu, erreur } = await executer(fichier, contenu, noter);
    if (erreur) throw new Error(erreur);
    if (!rendu) return noter("FIN OK : lecture seule, paquet inchangé.\n");
    const octets = await chiffrer(rendu, motDePasse);
    const relu = await dechiffrer(octets, motDePasse);
    if (JSON.stringify(relu) !== JSON.stringify(rendu)) throw new Error("Relecture différente de ce qui a été chiffré.");
    writeFileSync(`${paquet}.tmp`, octets);
    renameSync(`${paquet}.tmp`, paquet);
    noter(`FIN OK : ${contenu.mesMotifs.length} → ${rendu.mesMotifs.length} motifs, paquet de ${(octets.length / 1e6).toFixed(1)} Mo.\n`);
  } catch (e) {
    noter(`FIN ERREUR : ${e instanceof Error ? e.message : String(e)} Paquet inchangé.\n`);
  }
}

try {
  const { mesMotifs } = await ouvrir();
  mkdirSync(faits, { recursive: true });
  writeFileSync(etat, JSON.stringify({ pid: process.pid, depuis: new Date().toISOString() }));
  console.log(`Mot de passe accepté, ${mesMotifs.length} motifs. En attente de traitements dans ${travaux} (Ctrl+C pour arrêter).`);
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exit(e instanceof MotDePasseIncorrect ? 2 : 1);
}
process.on("exit", () => rmSync(etat, { force: true }));
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const) process.on(signal, () => process.exit(0));

for (;;) {
  for (const nom of readdirSync(travaux).filter((n) => /\.m?ts$/.test(n)).sort()) await traiter(nom);
  await new Promise((r) => setTimeout(r, 2000));
}
