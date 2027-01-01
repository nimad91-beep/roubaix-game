const revision="sha256-WJJFJM8NArNi1b1PvtRBMBzNVFj8T/iIy7D8OHDU10Q=", assets=[["index.html","sha256-Tbrtjx4Debf0xBBfCvoF3kvhHEHp7bOwkI2iQ8ktHck="],["play.js","sha256-dwxr0uT55N/fgP2LexftmOvrt1DxqadKFQpTG1lq2mU="],["catalog-SQU6DGJ5.js","sha256-b3pa/JZSzIN0vo/87OCs9G6qtkx+9Z0bXryG0jk/DwU="],["engine-6DVQVGLM.js","sha256-iXXCX/xjJd7sAKV0eTOhRhOGZNb4hPZPe3jw4GuaBWE="],["chunk-Z7QTXGAZ.js","sha256-4EzPE/gVAYkVbXa6beWnIl03oQ+28iMOY1fVGdatzLc="],["chunk-WGJWJICR.js","sha256-h66rZSZpb83TCDqLxbSHmMpmWwOmCSHTfZzq1Jj0MXo="],["chunk-TOHHLIOV.js","sha256-sR/xJsrZqYHVF9/+dZhtnTcsCTSptf+BBT91fDYpJzU="],["manifest.webmanifest","sha256-LmgcRQ08+WRQUUoZpZ9FbdUbykH0FJzQQ6qZRmwJjKY="],["icon-192.png","sha256-49b8fPGnUZickcUPrT0zXN+DdOAmCnkiugn7cXW6eGk="],["icon-512.png","sha256-MidV26A4v02WVIkVAl2lPWd+zNwZ8ERqtjW1Oq1KuEw="]];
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
