const revision="sha256-gfDAMmxTcRecDtF+u3/Qb37f9/NgC0SxUzsQTtEGGus=", assets=[["index.html","sha256-riP6E7Nt4MbHvJKLFxMpmyLFIeI5JhXeqQv/DcmWr0s="],["play.js","sha256-Wz4sPEXUeUkfYtsaq2DXqy+nTtOJ6cP4YRNNVN1767c="],["catalog-DHQFHG3E.js","sha256-v5hE0l/F5ruN/L03pouLAFmQmi9bhL1DyGCfavwfptY="],["engine-JSUR6ZDA.js","sha256-GgssTu+y17MTcD58mHIG4N6MoHK/9/FvEVgLwOSthVU="],["chunk-FE2RJVBH.js","sha256-OuC0Lby7QDFVEDEen50RtgWsFaN/Sibu83KtZffrzJE="],["chunk-6VTGC3QJ.js","sha256-ZWtWblPNowQe9JmF56tS4S4vKfhPGLK0EG1nLK5mAwo="],["chunk-U5HIBX4U.js","sha256-fDAXo8peR2VTx5k/wY+6aSVkgkrxNZvoI+HQG4uUySg="],["manifest.webmanifest","sha256-h8RZRMd4NoB3yBugtExfkbNbimK266wy6R1jV6SEzr8="],["icon-192.png","sha256-49b8fPGnUZickcUPrT0zXN+DdOAmCnkiugn7cXW6eGk="],["icon-512.png","sha256-MidV26A4v02WVIkVAl2lPWd+zNwZ8ERqtjW1Oq1KuEw="]];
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
