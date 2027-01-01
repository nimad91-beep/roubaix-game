const revision="sha256-WaRdc7PKMMExLa/rfeFjoWE9o1Q6abuJpqXK7kSSBZM=", assets=[["index.html","sha256-HN1dI/h5qPZeMwqHqO4WzFmo0w/pyk/Gm6ELunJJZAg="],["play.js","sha256-ZQCTAKlATK4PEV71Dnro/BWF7PEd81rw7Q/9+7JvXX0="],["catalog-EYBAXCFB.js","sha256-x+SGTOerO8UEyZgWjfugc+UQecjDBA5Djqz2xo+N408="],["engine-7UM3VP2C.js","sha256-KlVUipwvJa+RTg4Ah4hT2D0O/S1SmZm5riYUacRZ6UE="],["chunk-7RRODTXE.js","sha256-6f+x04cbA2AOkQnw+UJ72ZBfBbP6hkLlnlHUCIbY9h8="],["chunk-3DQ5XU2A.js","sha256-YbSGJhbf0EspVVDxgFOvhTQq5rMVXipLu4woDRqCLTE="],["chunk-75GOZYMH.js","sha256-NOICtwgLZwwL8kPPA/nDB14xPqpjE/VR+f3y9zxbpkA="],["manifest.webmanifest","sha256-h8RZRMd4NoB3yBugtExfkbNbimK266wy6R1jV6SEzr8="],["icon-192.png","sha256-49b8fPGnUZickcUPrT0zXN+DdOAmCnkiugn7cXW6eGk="],["icon-512.png","sha256-MidV26A4v02WVIkVAl2lPWd+zNwZ8ERqtjW1Oq1KuEw="]];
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
