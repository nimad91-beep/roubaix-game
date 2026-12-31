const revision="sha256-ylr1hjEH9kJC/bpiVaE27o/JnUMzidDSQDP/FZ9nA6c=", assets=[["index.html","sha256-HNWYEVuLjuVpwidIFbODCOziZ+t2MZu2sw3Y8ndKPF4="],["play.js","sha256-cp+OWMfq1PpJHCAvrncTJyg3uTdI/dIyB004+Em2CI4="],["catalog-TBADXBOD.js","sha256-5DotHUlZKFuysV+49R6m9muTy0KbmPsC/Y3pgkV1tLo="],["engine-73ETANJO.js","sha256-wP1/jqTH6s6KWyuPaGvSwqRXyhTsPmeZHOTbm+mZjCA="],["chunk-TEEPKDM2.js","sha256-7DZ98OyIuSM4+dq3XMHmXrwT1mHmRyiCxS7+6heuy70="],["chunk-ZSX7J3CZ.js","sha256-9LJYFwgf68IKRD8Z0Rp06+g5+wmrf6FbCVK9eFq6FaU="],["chunk-J3HMQV47.js","sha256-OKDUrD72SL0Vl+i8pzDcXEIL0XDfCD/3cTJgI9qUdu8="],["manifest.webmanifest","sha256-vwuDqirgR+l0fJOax3rBk2HKrw2txeHF9fM4M2WCDhQ="],["icon-192.png","sha256-49b8fPGnUZickcUPrT0zXN+DdOAmCnkiugn7cXW6eGk="],["icon-512.png","sha256-MidV26A4v02WVIkVAl2lPWd+zNwZ8ERqtjW1Oq1KuEw="]];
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
