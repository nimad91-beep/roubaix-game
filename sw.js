const revision="sha256-QwqzlGzX5vf3VWwHwBHFocrN2W/EYkjsuUn6uhtWYh8=", assets=[["index.html","sha256-JJhCMr4PGUMH6myb2Y2wJfrBDQ0QO6VOkh0oPHdeZi0="],["play.js","sha256-A49qdg7UwDMzu7BAnz85PZ47kPG8Nr7YBFM+7mCzgdY="],["catalog-PFNGGZ32.js","sha256-jw/S5FzODVhKUnrchbHdT0QKGO5E5bgt1EPiFKhyC8Y="],["engine-LU6OVO2X.js","sha256-1/NJuA6GnsMw9xocuB806Mqf6CvKaDnzqotTu3pDuqk="],["chunk-SXJNBOKA.js","sha256-cudAb7Jka48qmGDEJ2BZYfdWkWN04ZIOykwiopMpJjY="],["chunk-FURPASX7.js","sha256-DQa3r/x8Yaf8VmuIvgtOqcnia7pGWHnQIJKloG9PXUY="],["chunk-TT4VPTLG.js","sha256-xCC2KVH5gNj1SH7ox1bSYcMjD+4zC9hfUrbmu73DK0s="],["manifest.webmanifest","sha256-vwuDqirgR+l0fJOax3rBk2HKrw2txeHF9fM4M2WCDhQ="],["icon-192.png","sha256-49b8fPGnUZickcUPrT0zXN+DdOAmCnkiugn7cXW6eGk="],["icon-512.png","sha256-MidV26A4v02WVIkVAl2lPWd+zNwZ8ERqtjW1Oq1KuEw="]];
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
