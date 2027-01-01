const revision="sha256-uC9uM2345ruMh532Oj0w+QOlIfI3CKuftjBvEfbpMp8=", assets=[["index.html","sha256-nMpQ1XlYiA/4a/rBsguF3NQt0xQEj/AgfYxdgfdpDmM="],["play.js","sha256-X710/4itF3SCKQ83yAecq7NP7JQc2f6uM/jdtf+l07k="],["catalog-KRFNWRE6.js","sha256-KTlqpESXdznKlt1v/mF+dmecOhlXuxE46Oq3lUOPMYM="],["engine-2EUOV2BW.js","sha256-gcL5FQvlKM3ZHloQMk1eKaxvZ+xp/38dFPA3TtaLOBU="],["chunk-Z7QTXGAZ.js","sha256-4EzPE/gVAYkVbXa6beWnIl03oQ+28iMOY1fVGdatzLc="],["chunk-HAZQ5YR6.js","sha256-b44LnZn3C/j99ermPQ7wqDd1bkl4hvgXVDYAwny0Oag="],["chunk-G3IGWJRR.js","sha256-iVtpAxO2I9P+OEwOZ2YLQPLI5CQxsnuQwLrGa+YhMQI="],["manifest.webmanifest","sha256-vwuDqirgR+l0fJOax3rBk2HKrw2txeHF9fM4M2WCDhQ="],["icon-192.png","sha256-49b8fPGnUZickcUPrT0zXN+DdOAmCnkiugn7cXW6eGk="],["icon-512.png","sha256-MidV26A4v02WVIkVAl2lPWd+zNwZ8ERqtjW1Oq1KuEw="]];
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
