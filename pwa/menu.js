async function setupRoubaix(pack, size) {
  const panel = document.querySelector('#appMenu');
  const status = document.querySelector('#mast output');
  const textures = panel.querySelector('#textures');
  const install = document.querySelector('#install');
  const quality = document.querySelector('#quality');
  const key = 'roubaix-pwa-';
  const read = name => {
    try { return localStorage.getItem(key + name); } catch { return null; }
  };
  const save = (name, value) => localStorage.setItem(key + name, value);
  if (!read('graphics')) quality.value = screen.width <= 1280 ? 'deck' : 'desktop';

  let prompt, hd = false, downloading = false, failed = false, ready = false, update = false;
  function refresh() {
    const direct = quality.value === 'compat';
    const t = (en, da) => document.querySelector('#language').value === 'da' ? da : en;
    status.textContent = update ? t('Update ready · close all Roubaix windows','Opdatering klar · luk alle Roubaix-vinduer')
      : failed ? t('Download failed · retry online','Download mislykkedes · prøv igen online')
      : (hd && !direct ? 'HD' : 'Portable') + '  ·  ' + (ready ? t('Ready offline','Klar offline') : t('Online play','Onlinespil'));
    textures.textContent = direct ? 'Portable' : downloading ? t('Downloading…','Henter…') :
      hd ? t('Use Portable','Brug Portable') : t('Use HD','Brug HD') + ' · ' + size + ' MB';
    textures.disabled = direct || downloading;
    install.textContent = t('Install','Installer');
    install.hidden = !prompt;
  }
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    prompt = e;
    refresh();
  });
  install.onclick = async () => {
    await prompt.prompt();
    prompt = null;
    refresh();
  };
  quality.addEventListener('input', refresh);
  quality.addEventListener('change', refresh);
  document.querySelector('#language').addEventListener('change', refresh);
  refresh();
  if (!('serviceWorker' in navigator) || !('caches' in window)) {
    textures.hidden = true;
    return null;
  }
  navigator.serviceWorker.register('./sw.js', {updateViaCache:'none'}).then(reg => {
    function watch() {
      const worker = reg.installing;
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) {
          update = true;
          refresh();
        }
      });
    }
    update = !!reg.waiting;
    reg.addEventListener('updatefound', watch);
    watch();
    return navigator.serviceWorker.ready;
  }).then(() => { ready = true; refresh(); }).catch(() => { ready = false; refresh(); });

  // Use only a complete, verified pack. A lost cache falls back to embedded scans.
  const urls = pack.map(([name, hash]) => './desktop/' + name + '.webp?v=' + encodeURIComponent(hash));
  const cache = await caches.open('roubaix-hd-' + location.pathname.replace(/index\.html$/, ''));
  textures.onclick = async () => {
    try {
      if (!hd) {
        downloading = true;
        failed = false;
        refresh();
        const present = await Promise.all(urls.map(url => cache.match(url)));
        const missing = urls.flatMap((url, i) => present[i] ? [] :
          [new Request(url, {integrity:pack[i][1]})]);
        if (missing.length) await cache.addAll(missing);
        for (const request of await cache.keys()) {
          if (!urls.some(url => new URL(url, location.href).href === request.url)) await cache.delete(request);
        }
      }
      save('hd', hd ? 'off' : 'on');
      hd = !hd;
    } catch {
      failed = true;
    } finally {
      downloading = false;
      refresh();
    }
  };
  if (read('hd') === 'on') {
    const keys = new Set((await cache.keys()).map(request => request.url));
    hd = urls.every(url => keys.has(new URL(url, location.href).href));
    refresh();
  }
  // No image bytes or object URLs are needed while configuring a ride.
  let loaded;
  return async () => {
    if (!hd) return null;
    if (loaded) return loaded;
    const maps = await Promise.all(urls.map(url => cache.match(url)));
    if (!maps.every(Boolean)) {
      hd = false;
      refresh();
      return null;
    }
    const entries = await Promise.all(maps.map(async (response,i) =>
      [pack[i][0], URL.createObjectURL(await response.blob())]));
    return loaded = Object.fromEntries(entries);
  };
}
