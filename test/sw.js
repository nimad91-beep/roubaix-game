const revision="sha256-r+jgoJm5gAAtuNYRJ4NzX4poRpy3DmSMqkma6dNM9uU=", assets=[["index.html","sha256-bG/hpBYZv5DTsJM4Gb1cFzLRcFRSgijJkZtNuDX89FU="],["play.js","sha256-7bv5By1RGdYTnO3YCQ8pqB6mLAs5/0NWtdRv1n1EHHI="],["catalog-WTTAHOGI.js","sha256-J63RH+x9pMfeaCZp6mxN0NarfKY+wn2JFH6R1PdKGsc="],["engine-2UKRTLCY.js","sha256-jw0JNiEBgExhlu8OJXoldCVLvaqrtbUUDvnyz3zOuGw="],["chunk-FE2RJVBH.js","sha256-OuC0Lby7QDFVEDEen50RtgWsFaN/Sibu83KtZffrzJE="],["chunk-7WKRVSNK.js","sha256-tWcTnOma724IN/6Xv7vXVr5hWFAosF6g06HBRxJQbBY="],["chunk-2GOEDG32.js","sha256-sFlCKqsLf5naZt+GGg3uRriTpuW0OdgxFARJl61CwmA="],["manifest.webmanifest","sha256-LmgcRQ08+WRQUUoZpZ9FbdUbykH0FJzQQ6qZRmwJjKY="],["icon-192.png","sha256-49b8fPGnUZickcUPrT0zXN+DdOAmCnkiugn7cXW6eGk="],["icon-512.png","sha256-MidV26A4v02WVIkVAl2lPWd+zNwZ8ERqtjW1Oq1KuEw="]];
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
