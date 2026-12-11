import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { versRelatif } from "./src/coeur/chemin.ts";

function lister(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    return statSync(chemin).isDirectory() ? lister(chemin) : [chemin];
  });
}

// Service worker écrit après la construction : liste exacte des fichiers à garder hors ligne,
// version tirée de leur contenu (un changement de fichier = une nouvelle version).
function serviceWorker(): Plugin {
  let sortie = "dist";
  return {
    name: "motifs-service-worker",
    apply: "build",
    configResolved(config) {
      sortie = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const fichiers = lister(sortie)
        .map((f) => relative(sortie, f).replaceAll("\\", "/"))
        // Photos d'essences (18 Mo) : gardées à la première vue plutôt qu'à l'installation (sw.js).
        // Contenu privé chiffré (spec 027) : téléchargé seulement au déverrouillage.
        .filter((f) => f !== "sw.js" && !f.endsWith(".map") && !f.startsWith("essences/") && !f.startsWith("prive/"))
        .sort();
      const empreinte = createHash("sha256");
      for (const f of fichiers) empreinte.update(f).update(readFileSync(join(sortie, f)));
      const modele = readFileSync(resolve("src/sw.js"), "utf8");
      const code = modele
        .replace('"__VERSION__"', JSON.stringify(empreinte.digest("hex").slice(0, 12)))
        .replace("__FICHIERS__", JSON.stringify(["./", ...fichiers.filter((f) => f !== "index.html")]));
      writeFileSync(join(sortie, "sw.js"), code);
    },
  };
}

// Tracés du corpus réécrits en commandes relatives au moment de l’import (spec 022) : même tracé au point près,
// paquet allégé d’un tiers (moitié une fois compressé). Les fichiers de src/donnees/ et la chaîne de relevé ne changent pas.
function tracesRelatifs(): Plugin {
  const AIRE = /[\\/]src[\\/]donnees[\\/](?!sources|usages|organisations|essences)[a-z-]+\.json$/;
  return {
    name: "motifs-traces-relatifs",
    enforce: "pre",
    transform(code, id) {
      const [chemin, requete = ""] = id.split("?");
      // ?raw (texte brut, lu par les tests) et les autres variantes restent tels quels.
      if (!AIRE.test(chemin) || (requete && requete !== "import")) return null;
      const motifs = JSON.parse(code) as { trace?: { d?: string } }[];
      for (const m of motifs) if (m.trace?.d) m.trace.d = versRelatif(m.trace.d);
      return { code: JSON.stringify(motifs), map: null };
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [tracesRelatifs(), serviceWorker()],
  // Le corpus (JSON) tient dans le paquet principal : l’appli entière est gardée hors ligne.
  // 994 motifs au 5 décembre 2026 : 5,4 Mo, 1,8 Mo compressé (tracés relatifs) ; le seuil suit le corpus.
  build: { target: "es2022", assetsInlineLimit: 0, chunkSizeWarningLimit: 5600 },
  test: { include: ["src/**/*.test.ts"] },
});
