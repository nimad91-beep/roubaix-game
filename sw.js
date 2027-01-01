const revision="sha256-3P0a7//yUMULcnLtgPGNyEZSohenZfm2TywHHnwjEDo=", assets=[["index.html","sha256-N1qEEC4uoM56fC+ALQsHf+pZkFOBJTIZYWoaJTaeDfE="],["play.js","sha256-zKKy8W7s6SJwi6R86HZEwJRcdZVHlKsGhIE0bsY80GQ="],["catalog-7GEKMRCT.js","sha256-8zXLkaAxGnoBtKtBCwGC5cinvm0u34XGEQohUF9Lhb8="],["engine-KVP5BWIP.js","sha256-hx3f9s2ZFrrJ56EqUXuTrtw7XLXS1/aZkmW9r4BWqIs="],["chunk-3MPZEZGW.js","sha256-4Pi0YzoXDKio5WknTOSfVAwnN4WikCjOM1nUPgcpH/U="],["chunk-6ZRZVYHK.js","sha256-RP6avmYIl+lwpHFpSRMjyuWlw1jxyKlQpL+ING8yopg="],["chunk-Q5E47VT3.js","sha256-XlFjmjn0nYXSGZ1AgifvUYZ+fCuUVVwlkdo/mzCOvh8="],["manifest.webmanifest","sha256-vwuDqirgR+l0fJOax3rBk2HKrw2txeHF9fM4M2WCDhQ="],["icon-192.png","sha256-49b8fPGnUZickcUPrT0zXN+DdOAmCnkiugn7cXW6eGk="],["icon-512.png","sha256-MidV26A4v02WVIkVAl2lPWd+zNwZ8ERqtjW1Oq1KuEw="]];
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
