const C = 'nemes-9', G = 'https://www.gstatic.com/firebasejs/12.18.0/';
const OWN = ['./', 'style.css', 'config.js', 'app.js', 'calc.js', 'icons.js', 'news.js', 'store-firebase.js', 'store-local.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(C).then(async (c) => {
  await c.addAll(OWN.map((u) => new Request(u, { cache: 'reload' })));
  await Promise.allSettled(['firebase-app.js', 'firebase-auth.js', 'firebase-firestore.js'].map((f) => c.add(G + f)));
  await self.skipWaiting();
})));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('nemes-') && x !== C).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (r.url.startsWith(G)) {
    e.respondWith(caches.match(r.url).then((m) => m || fetch(r).then((x) => { if (x.ok) { const y = x.clone(); caches.open(C).then((c) => c.put(r.url, y)); } return x; })));
  } else if (u.origin === location.origin && u.href.startsWith(self.registration.scope)) {
    const key = r.mode === 'navigate' ? './' : r;
    e.respondWith((async () => {
      const c = await caches.open(C), old = await c.match(key, { ignoreSearch: true });
      const net = fetch(r.url, { cache: 'no-cache' }).then((x) => { if (x.ok) c.put(key, x.clone()); return x; });
      if (!old) return net;
      net.catch(() => {});
      return Promise.race([net.catch(() => old), new Promise((f) => setTimeout(() => f(old), 3000))]);
    })());
  }
});
