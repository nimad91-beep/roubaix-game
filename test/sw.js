const revision="sha256-XZhKwulewP2Ofq3utWGDdKnXiIn7o8zpy03mdpgg2KA=", assets=[["index.html","sha256-ghAMNOXBhJtpBJvr7Ag6OevipTM5qTUmgts/XCqPPQ0="],["play.js","sha256-msMOwauKZ/6do4TboNeBo0AcqnJcLL8kcR+jNm7PLXM="],["catalog-MUAJ6UDE.js","sha256-2qJqATfvArPkSKXHPEISSbn46NbkukfOc6Zp2jjM/J0="],["engine-U3PWNU5A.js","sha256-IQiJhPeRydA9JT1gVapU3yIyVBJ5uiHKkF5ceVcLbmg="],["chunk-7RRODTXE.js","sha256-6f+x04cbA2AOkQnw+UJ72ZBfBbP6hkLlnlHUCIbY9h8="],["chunk-IOAX4P2B.js","sha256-z75ZPOkdWZURsd7SUS5GL5zvMTF5lgsEW5dLUXdBFH4="],["chunk-5UMCO4ZZ.js","sha256-iLkXc4sbTa5FkQ3dtn7qe5FGVZqFTUITECL8/1hn5G4="],["manifest.webmanifest","sha256-LmgcRQ08+WRQUUoZpZ9FbdUbykH0FJzQQ6qZRmwJjKY="],["icon-192.png","sha256-49b8fPGnUZickcUPrT0zXN+DdOAmCnkiugn7cXW6eGk="],["icon-512.png","sha256-MidV26A4v02WVIkVAl2lPWd+zNwZ8ERqtjW1Oq1KuEw="]];
// The build supplies revision and assets. A failed install leaves the old game intact.
const prefix = 'roubaix-shell-' + self.registration.scope + '-';
const current = prefix + revision;
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(current);
    await cache.addAll(assets.map(([path, integrity]) =>
      new Request(path, {integrity, cache:'reload'})));
  })());
});
// Wait until all open races are closed before replacing a version.
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== current) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  url.search = '';
  const path = url.href === self.registration.scope ? 'index.html' :
    assets.find(([name]) => new URL(name, self.registration.scope).href === url.href)?.[0];
  if (!path) return;
  event.respondWith(caches.open(current).then(async cache =>
    (await cache.match(path)) || fetch(event.request)));
});
