const revision="sha256-QW8J19qvRR7zuVFqOKiQGXPQzuPHtvGrJgG1llrVupM=", assets=[["index.html","sha256-HN1dI/h5qPZeMwqHqO4WzFmo0w/pyk/Gm6ELunJJZAg="],["play.js","sha256-XbZo0v5Eg27fX8KuaGGR2RWizppm00/sIaMa83rWlRg="],["catalog-UB3J4567.js","sha256-hm4JLqOWcpwvqBrZ5FV5hbNW9PRVlJsYEFsXuH57n8U="],["engine-VGWXJNW3.js","sha256-I0zFzsMzHrWwxikVwDOdarQOhIvCm/2i9SeQUdHu89Q="],["chunk-7RRODTXE.js","sha256-6f+x04cbA2AOkQnw+UJ72ZBfBbP6hkLlnlHUCIbY9h8="],["chunk-TMMCUBMB.js","sha256-DqQ5UMbsgGmEz1xBFrhvsX5B7nmYRF8QkcCEgevaRtU="],["chunk-75GOZYMH.js","sha256-NOICtwgLZwwL8kPPA/nDB14xPqpjE/VR+f3y9zxbpkA="],["manifest.webmanifest","sha256-h8RZRMd4NoB3yBugtExfkbNbimK266wy6R1jV6SEzr8="],["icon-192.png","sha256-49b8fPGnUZickcUPrT0zXN+DdOAmCnkiugn7cXW6eGk="],["icon-512.png","sha256-MidV26A4v02WVIkVAl2lPWd+zNwZ8ERqtjW1Oq1KuEw="]];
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
