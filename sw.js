const revision="sha256-mwuFHdOAp6L37/tXbT1QlFX9ILb94p4Aj/SJq8xc9bA=", assets=[["index.html","sha256-SRctk22rJn5TIbImUh7l3bA+Ri1YhSNcULM/VjaA8nU="],["play.js","sha256-S3QHUf1AwU6SZqgT3g826b9PgmyCwH3M1je1fqQJJGE="],["catalog-7O6PWXGC.js","sha256-DXVRE6ZGIa6JXD3DWk57jqT3IDsJ6FC1BoB9H2cj164="],["engine-YKPND6YZ.js","sha256-RS+oBbloYRy8N3kgX1MFmlxdrIgRk/J2WIjrR6GpLo0="],["chunk-4BLSAQQ3.js","sha256-fVo31D7gPGnHngb2iOktGc9HYIHW4kC9IkT4I88UULo="],["chunk-VY5IRNAP.js","sha256-jdh7X45XSdwB4HT4d23rXaZObaHziLWiG5dbuBZORow="],["manifest.webmanifest","sha256-vwuDqirgR+l0fJOax3rBk2HKrw2txeHF9fM4M2WCDhQ="],["icon-192.png","sha256-49b8fPGnUZickcUPrT0zXN+DdOAmCnkiugn7cXW6eGk="],["icon-512.png","sha256-MidV26A4v02WVIkVAl2lPWd+zNwZ8ERqtjW1Oq1KuEw="]];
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
