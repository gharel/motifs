// Service worker de Motifs : tout fonctionne hors ligne, corpus compris.
// Les deux valeurs ci-dessous sont remplies à la construction (vite.config.ts).
const VERSION = "__VERSION__";
const FICHIERS = __FICHIERS__;
const CACHE = `motifs-${VERSION}`;

self.addEventListener("install", (e) => {
  // « no-cache » : une copie gardée par le navigateur (10 min sur GitHub Pages) ne doit pas entrer dans la nouvelle version.
  // Activée tout de suite : une ancienne version gardée ne doit jamais servir une page dont les fichiers ont disparu du serveur.
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: "no-cache" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      for (const cle of await caches.keys()) if (cle.startsWith("motifs-") && cle !== CACHE) await caches.delete(cle);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (e) => {
  if (e.data === "activer" || e.data?.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (e) => {
  const requete = e.request;
  if (requete.method !== "GET" || new URL(requete.url).origin !== self.location.origin) return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      // Page d’accueil : réseau d’abord (toujours la page qui va avec les fichiers publiés), copie gardée pour le hors-ligne.
      if (requete.mode === "navigate") {
        try {
          const reponse = await fetch(requete, { cache: "no-store" });
          if (reponse.ok) {
            cache.put("./", reponse.clone());
            return reponse;
          }
        } catch {
          // hors ligne : la copie gardée
        }
        return (await cache.match("./")) || fetch(requete);
      }
      const garde = await cache.match(requete, { ignoreSearch: true });
      if (garde) return garde;
      const reponse = await fetch(requete);
      // Photos d'essences : hors de l'installation, gardées pour le hors-ligne dès leur première vue.
      if (reponse.ok && new URL(requete.url).pathname.includes("/essences/")) cache.put(requete, reponse.clone());
      return reponse;
    })(),
  );
});
