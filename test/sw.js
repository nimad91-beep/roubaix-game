const revision="sha256-KRq1mrAv6Yv4bwWi+AgOCdAbnjLYH5eLKUalPYxC2YA=", assets=[["index.html","sha256-pmOMPH4hjYE0FEaivRieGXh5BLpKbquaB/GpK6OA2wo="],["play.js","sha256-Gk8GbbJeaVE5w3kIlyWAsZk+mf53jFktiGywbK3iJkA="],["catalog-2VWIEUXE.js","sha256-22aB27WB4esRPMGwQdiXGmicivpP6iJWNo0iQJjIMKc="],["engine-VDJXJHBU.js","sha256-WfA5sbr/MmiSfEJ1U2L0vGqehNeWR2RV03T03rxfuck="],["chunk-7RRODTXE.js","sha256-6f+x04cbA2AOkQnw+UJ72ZBfBbP6hkLlnlHUCIbY9h8="],["chunk-FEGCWPNW.js","sha256-VIvqf7QFs6Tnw6sXXS6wq42Say2vqGbQZZ5rQYu7cmQ="],["chunk-TX5QHXU4.js","sha256-GSxLJSUY/vn0FpL5HMZprwdDMrQ/WaW3saiAJYH8R2Q="],["manifest.webmanifest","sha256-LmgcRQ08+WRQUUoZpZ9FbdUbykH0FJzQQ6qZRmwJjKY="],["icon-192.png","sha256-49b8fPGnUZickcUPrT0zXN+DdOAmCnkiugn7cXW6eGk="],["icon-512.png","sha256-MidV26A4v02WVIkVAl2lPWd+zNwZ8ERqtjW1Oq1KuEw="]];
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
