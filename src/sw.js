// Service worker de Motifs : tout fonctionne hors ligne, corpus compris.
// Les deux valeurs ci-dessous sont remplies à la construction (vite.config.ts).
const VERSION = "__VERSION__";
const FICHIERS = __FICHIERS__;
const CACHE = `motifs-${VERSION}`;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)));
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
  if (e.data === "activer") self.skipWaiting();
});

self.addEventListener("fetch", (e) => {
  const requete = e.request;
  if (requete.method !== "GET" || new URL(requete.url).origin !== self.location.origin) return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      if (requete.mode === "navigate") return (await cache.match("./")) || fetch(requete);
      const garde = await cache.match(requete, { ignoreSearch: true });
      if (garde) return garde;
      const reponse = await fetch(requete);
      // Photos d'essences : hors de l'installation, gardées pour le hors-ligne dès leur première vue.
      if (reponse.ok && new URL(requete.url).pathname.includes("/essences/")) cache.put(requete, reponse.clone());
      return reponse;
    })(),
  );
});
