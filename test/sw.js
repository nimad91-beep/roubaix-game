const revision="sha256-/Rx+70nG9AirX57HZxbu7aNVzNxMomahhRt9aCZJ090=", assets=[["index.html","sha256-cbFQwP3YkymUrrAeySA74N2qst+carsIXRAAh7XpvGc="],["play.js","sha256-5xIT4nS8UknMUTX3w5jTJqSahUjHKYHxlWQknJMs97o="],["catalog-PPIEKFNR.js","sha256-R8MCXq2fl7utUDif47mmZJyJDk95qFuQUaheNmNmpO4="],["engine-R7VFC4AH.js","sha256-SRujba7SJZjfmKsSruQk+h5xHROmevcDrkKmBluJWh4="],["chunk-FE2RJVBH.js","sha256-OuC0Lby7QDFVEDEen50RtgWsFaN/Sibu83KtZffrzJE="],["chunk-57BSGXNH.js","sha256-5Lba95eg2i3YDDFuACr6b+65nTxSPUg2rWOTB5tKSjw="],["chunk-ILYHIHQO.js","sha256-i7967rckchSRhUZ8o8hnaq8PpvO2nAwFcS3L8kJVcsc="],["manifest.webmanifest","sha256-LmgcRQ08+WRQUUoZpZ9FbdUbykH0FJzQQ6qZRmwJjKY="],["icon-192.png","sha256-49b8fPGnUZickcUPrT0zXN+DdOAmCnkiugn7cXW6eGk="],["icon-512.png","sha256-MidV26A4v02WVIkVAl2lPWd+zNwZ8ERqtjW1Oq1KuEw="]];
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
