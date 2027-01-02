const revision="sha256-PxW+LLilyV/RPULRrASl5CjrzWy4NSPcSulIm/qBwGA=", assets=[["index.html","sha256-USrdMX8lgTdKu1xWk10s/pPlwU1o6V/hjDGbYx04N54="],["play.js","sha256-WoF0QPCIgvhjHQmrNadWH92Ek8XC0+O+kYF+hz9JyEE="],["catalog-XQJM6HJN.js","sha256-izZI6fX7XYG+9utXtwxXdu2iCP3GS+4cdqASj4XV7Mg="],["engine-PGCT63H3.js","sha256-bsFa0cSDOH9pd7kxFvY3A8cMA9teFHkzKdtY42FRNKc="],["chunk-FE2RJVBH.js","sha256-OuC0Lby7QDFVEDEen50RtgWsFaN/Sibu83KtZffrzJE="],["chunk-MSFVSFTM.js","sha256-q5VStLkdHn2BhEQUm/CNq/xa1REJgkAYcW7mXD/ltjo="],["chunk-ZWYTIY6C.js","sha256-yjEldO9LQQNk62xKaenm6CECA1gdv5wCMbo3p/w6ZD8="],["manifest.webmanifest","sha256-h8RZRMd4NoB3yBugtExfkbNbimK266wy6R1jV6SEzr8="],["icon-192.png","sha256-49b8fPGnUZickcUPrT0zXN+DdOAmCnkiugn7cXW6eGk="],["icon-512.png","sha256-MidV26A4v02WVIkVAl2lPWd+zNwZ8ERqtjW1Oq1KuEw="]];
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
