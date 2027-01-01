const revision="sha256-fDck93VVr20ghROKz5wcv0oQvOKaJngzM8dteOhrQ1s=", assets=[["index.html","sha256-pmOMPH4hjYE0FEaivRieGXh5BLpKbquaB/GpK6OA2wo="],["play.js","sha256-BAcVYEimaE8m9xXMpIEc4YYzQNGiaehB8gf+kCtNgjY="],["catalog-ZE2RIJV6.js","sha256-URt9lIP6W+U2CEqNllVwHUAKRaxr95bL1c/Un/+fe+0="],["engine-HJTGRYPT.js","sha256-+RN+m1WPtezwMFgedWFnBxuUnY9/2zfAOO9UFyu7jr8="],["chunk-7RRODTXE.js","sha256-6f+x04cbA2AOkQnw+UJ72ZBfBbP6hkLlnlHUCIbY9h8="],["chunk-LXFVX5BX.js","sha256-ZA5aG6J7MG3ff7ApwbOalQIHxX6mEW1DoAVXig/GVes="],["chunk-HMDLR4HL.js","sha256-GzQMa7sQl0CZalFK/YtAAZPWkk+gEoQaXjR7awSnhC0="],["manifest.webmanifest","sha256-LmgcRQ08+WRQUUoZpZ9FbdUbykH0FJzQQ6qZRmwJjKY="],["icon-192.png","sha256-49b8fPGnUZickcUPrT0zXN+DdOAmCnkiugn7cXW6eGk="],["icon-512.png","sha256-MidV26A4v02WVIkVAl2lPWd+zNwZ8ERqtjW1Oq1KuEw="]];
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
