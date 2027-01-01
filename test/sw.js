const revision="sha256-xPWBQtACN4CSU31Df9l5w+yzBSuG8SKeEFsT7zNN1Tw=", assets=[["index.html","sha256-0J0QRQxnmDMOVZb6I94mYE2VloYVOjRa1foufvs5Hgo="],["play.js","sha256-sHzqDQaNVnQC+2d6jfaatX+N4qEXN6m4v7i73xNIHrE="],["catalog-EGVU7PNN.js","sha256-Jz60EVCmxP9sVZDDw6X6wHYKqwC6W9ZqReVfWx3swMU="],["engine-UD5DSIDO.js","sha256-As+ec240FQ8hqBt4ecnefoSM5f0vU+lfdx5nBXyy2gU="],["chunk-BMZVEMNM.js","sha256-UuRHpUlQ/7hr0hWZDqCqOluAuFnpTcFI+EFw5CTl3gE="],["chunk-B553WEW2.js","sha256-DE8+gkbUQUhh06VLvIjUoiWgac37nRiiA9NLVwFT6bE="],["chunk-XAOHRBB5.js","sha256-g40BQBqNRxe0ljNCSHEml78xMJsPQRRJvFj1Ng/zo7I="],["manifest.webmanifest","sha256-942BEmc4/mBYOiV27caA2rqyDAmb2/ZWAYsTdk3MAqw="],["icon-192.png","sha256-49b8fPGnUZickcUPrT0zXN+DdOAmCnkiugn7cXW6eGk="],["icon-512.png","sha256-MidV26A4v02WVIkVAl2lPWd+zNwZ8ERqtjW1Oq1KuEw="]];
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
