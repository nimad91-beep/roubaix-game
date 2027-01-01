const revision="sha256-dgaVYanvmhcrQX57BGoJqwRrX3RXYb4th5zozePi5Xc=", assets=[["index.html","sha256-nMpQ1XlYiA/4a/rBsguF3NQt0xQEj/AgfYxdgfdpDmM="],["play.js","sha256-IAPQ/QBnjGHoKU0IkbKkwtx0hW6GPICXLXE9/uPxb/U="],["catalog-YOTOMPYT.js","sha256-Z3xxRvQGU0J8Ymyz0QHoh0J5N8rkUknrKeOV1o31Wsw="],["engine-K43ZU3LA.js","sha256-e3Ylp0BfYtGYR1chY5PXbR3PvwyUkx8XXzi8FydIQRs="],["chunk-Z7QTXGAZ.js","sha256-4EzPE/gVAYkVbXa6beWnIl03oQ+28iMOY1fVGdatzLc="],["chunk-QEWRGEHN.js","sha256-drGsvA3g6tOtcm3lNc/B9ujYsBMm2SyM8g8caJT5+tA="],["chunk-KY56V5TN.js","sha256-aWlJUodY/DtXU+h1iGkhPDtMEHgxLU21OjZKWA3LW3M="],["manifest.webmanifest","sha256-h8RZRMd4NoB3yBugtExfkbNbimK266wy6R1jV6SEzr8="],["icon-192.png","sha256-49b8fPGnUZickcUPrT0zXN+DdOAmCnkiugn7cXW6eGk="],["icon-512.png","sha256-MidV26A4v02WVIkVAl2lPWd+zNwZ8ERqtjW1Oq1KuEw="]];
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
