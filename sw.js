const revision="sha256-NHz9FyDH7mIJxwQr6wgv/y6Q4DbOks9+7yk+5LCpePI=", assets=[["index.html","sha256-N2U5j6Ig+C+Hb0OVoiIIuLjwHaMJ2r2rCu3iwwUlLa8="],["play.js","sha256-fSbWaSijuY5UnibuHN3Ki7MK8ZzpK61os6zURpR631I="],["catalog-5U2GY6M3.js","sha256-yrOl7dX5WfrQlqEL7VbD/HnLdtGKkdaIYXz1+SXNWTg="],["engine-Y2XCZVRR.js","sha256-JNbC41Ldj/AaNlhj3QHHFg5altPsvax7QuQdibygHHY="],["chunk-TEEPKDM2.js","sha256-7DZ98OyIuSM4+dq3XMHmXrwT1mHmRyiCxS7+6heuy70="],["chunk-SNKN7RLE.js","sha256-cAiZi+SvtFlSLD4Qp3BpGPd4Vh13BwJp62lZQYLsOT4="],["chunk-IVKWGYYL.js","sha256-X2htaDo3LbNqT9j8QRqMnaBexvvCU3n4w31gQYD1fck="],["manifest.webmanifest","sha256-vwuDqirgR+l0fJOax3rBk2HKrw2txeHF9fM4M2WCDhQ="],["icon-192.png","sha256-49b8fPGnUZickcUPrT0zXN+DdOAmCnkiugn7cXW6eGk="],["icon-512.png","sha256-MidV26A4v02WVIkVAl2lPWd+zNwZ8ERqtjW1Oq1KuEw="]];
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
