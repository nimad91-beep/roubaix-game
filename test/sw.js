const revision="sha256-wS9QxSKWg+PxNzV34jzs+JDoSYATg0e9VgPcsa+x5mM=", assets=[["index.html","sha256-pmOMPH4hjYE0FEaivRieGXh5BLpKbquaB/GpK6OA2wo="],["play.js","sha256-27n1Ix+1eG76j976w80FWPOiYJqhFWmDmsy3yGQ34Ys="],["catalog-2M23OVXG.js","sha256-PmmV/41qlh/yauw1m4BcNVwmBuXgYWmflYO3Z0mJ2eA="],["engine-I3QG3F4R.js","sha256-bvo//Kfx3JL5HxQfLYL6R9ohLq3MiI2GWPeQpsh4vPA="],["chunk-7RRODTXE.js","sha256-6f+x04cbA2AOkQnw+UJ72ZBfBbP6hkLlnlHUCIbY9h8="],["chunk-5KJO6OUP.js","sha256-nfDdSBTFO5k7FWod/DvUL3wPl3w58xbj2TivR886+OU="],["chunk-HMDLR4HL.js","sha256-GzQMa7sQl0CZalFK/YtAAZPWkk+gEoQaXjR7awSnhC0="],["manifest.webmanifest","sha256-LmgcRQ08+WRQUUoZpZ9FbdUbykH0FJzQQ6qZRmwJjKY="],["icon-192.png","sha256-49b8fPGnUZickcUPrT0zXN+DdOAmCnkiugn7cXW6eGk="],["icon-512.png","sha256-MidV26A4v02WVIkVAl2lPWd+zNwZ8ERqtjW1Oq1KuEw="]];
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
