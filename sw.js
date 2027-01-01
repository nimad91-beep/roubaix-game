const revision="sha256-q6+w1nzT7x3UUHTxrZ5rY5apDRJh0eX92ce6iciE3PE=", assets=[["index.html","sha256-HN1dI/h5qPZeMwqHqO4WzFmo0w/pyk/Gm6ELunJJZAg="],["play.js","sha256-FgT/F5GlV32nTciLejRbs6vDnSb4vkbeFDXCnlZinkg="],["catalog-46GBQSAX.js","sha256-CwpW2KJFXgT8V1mgKUMvGbb1FpPDRMZXedcmrb5jWtg="],["engine-WCIHPTDC.js","sha256-mvU8qeOkx3wfnqUYFPFJlCwr2Th/BvPmQkhKAoArG+E="],["chunk-7RRODTXE.js","sha256-6f+x04cbA2AOkQnw+UJ72ZBfBbP6hkLlnlHUCIbY9h8="],["chunk-45H3ZPSK.js","sha256-lr7QyPQ2ni8QjDrC6ko47xkBfzBRqV6WGzbgSJPXsMc="],["chunk-PTQ6P5FM.js","sha256-rQZmnYROMUMvh4TjylC1EYJjadKf3x57B96fCkezMdk="],["manifest.webmanifest","sha256-h8RZRMd4NoB3yBugtExfkbNbimK266wy6R1jV6SEzr8="],["icon-192.png","sha256-49b8fPGnUZickcUPrT0zXN+DdOAmCnkiugn7cXW6eGk="],["icon-512.png","sha256-MidV26A4v02WVIkVAl2lPWd+zNwZ8ERqtjW1Oq1KuEw="]];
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
