// Révision mandarin : fonctionnement hors ligne.
// Pages : réseau d'abord (les mises à jour arrivent dès qu'on est en ligne), cache si hors ligne.
// Autres fichiers et polices : cache d'abord.
const V = 'mandarin-v1';
const FONTS = 'mandarin-fonts';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== V && k !== FONTS).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    if (r.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('.html')) {
      e.respondWith(
        fetch(r).then(res => {
          const copy = res.clone();
          caches.open(V).then(c => c.put(r, copy));
          return res;
        }).catch(() => caches.match(r).then(m => m || caches.match('./index.html')))
      );
      return;
    }
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => {
      const copy = res.clone();
      caches.open(V).then(c => c.put(r, copy));
      return res;
    })));
    return;
  }
  if (/(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(FONTS).then(c => c.match(r).then(m => m || fetch(r).then(res => {
      c.put(r, res.clone());
      return res;
    }))));
  }
});
