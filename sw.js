const revision="sha256-T/Zg1ojlexqJsZSK7IiuMPEsPGSIPYGH3e78D9Il3Fc=", assets=[["index.html","sha256-N1qEEC4uoM56fC+ALQsHf+pZkFOBJTIZYWoaJTaeDfE="],["play.js","sha256-hmPSDw5Wb4W0to00d9Ojne1Yu7mI/A39T0lSJmuJfPI="],["catalog-6XR3MJ3M.js","sha256-zWbRiygrwk9CUPYAoDLU8cm/nmywyT8HpkCC9lIK/aY="],["engine-TJYD2GKY.js","sha256-gv6qOHuefctkGSLd6k5HG/pjp1eY6fopq5upULGS1MQ="],["chunk-RUASWXO6.js","sha256-xgqFZZOjlaPGvDeNP8k6t2yORvw8heXpfB/cq6KIcdQ="],["chunk-B23Y7UNC.js","sha256-P964J8T+qf0VCct0ZvlqqLh2QfATmAN8z8ME94DcDFA="],["chunk-YQ7DE7AN.js","sha256-gDJ9i5B/4R3TRoPl91hwclht+/aINfVbtpRSBIMNdm8="],["manifest.webmanifest","sha256-vwuDqirgR+l0fJOax3rBk2HKrw2txeHF9fM4M2WCDhQ="],["icon-192.png","sha256-49b8fPGnUZickcUPrT0zXN+DdOAmCnkiugn7cXW6eGk="],["icon-512.png","sha256-MidV26A4v02WVIkVAl2lPWd+zNwZ8ERqtjW1Oq1KuEw="]];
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
