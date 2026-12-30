async function setupRoubaix(pack, size) {
  const panel = document.querySelector('#appMenu');
  const status = panel.querySelector('output');
  const textures = panel.querySelector('#textures');
  const install = panel.querySelector('#install');
  const quality = document.querySelector('#quality');
  const key = 'roubaix-pwa-';
  const read = name => {
    try { return localStorage.getItem(key + name); } catch { return null; }
  };
  const save = (name, value) => localStorage.setItem(key + name, value);
  quality.value = read('graphics') || (screen.width <= 1280 ? 'deck' : 'extreme');
  quality.addEventListener('change', () => {
    try { save('graphics', quality.value); } catch {}
  });

  let prompt, pending = false, hd = false, downloading = false, failed = false, ready = false, update = false;
  function refresh() {
    const t = (en, da) => document.querySelector('#language').value === 'da' ? da : en;
    status.textContent = update ? t('Update ready · close all Roubaix windows','Opdatering klar · luk alle Roubaix-vinduer')
      : failed ? t('Download failed · retry online','Download mislykkedes · prøv igen online')
      : (hd ? 'HD' : 'Portable') + '  ·  ' + (ready ? t('Ready offline','Klar offline') : t('Online play','Onlinespil'));
    textures.textContent = pending ? t('Apply textures','Anvend teksturer') : downloading ? t('Downloading…','Henter…') :
      hd ? t('Use Portable','Brug Portable') : t('Use HD','Brug HD') + ' · ' + size + ' MB';
    textures.disabled = downloading;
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
      if (pending) return location.reload();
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
      // Never interrupt a race started during a download.
      if (!document.querySelector('#menu').hidden) location.reload();
      else {
        pending = true;
        downloading = false;
        refresh();
      }
    } catch {
      failed = true;
      downloading = false;
      refresh();
    }
  };
  if (read('hd') !== 'on') return null;
  const maps = await Promise.all(urls.map(url => cache.match(url)));
  if (!maps.every(Boolean)) return null;
  const entries = await Promise.all(maps.map(async (response,i) =>
    [pack[i][0], URL.createObjectURL(await response.blob())]));
  hd = true;
  refresh();
  return Object.fromEntries(entries);
}
