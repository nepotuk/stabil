// Damit die App auch ohne Netz aufgeht. Persönliche Daten landen nie in diesem Speicher.
const C = 'stabil-1', BASE = self.registration.scope;
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'icon.png', 'app.webmanifest'])).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('stabil-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || !r.url.startsWith(BASE)) return;
  const key = r.mode === 'navigate' ? BASE : r;
  e.respondWith(fetch(r.mode === 'navigate' ? r.url : r, { cache: 'no-cache', signal: AbortSignal.timeout(5000) }).then(a => { if (a.ok) { const k = a.clone(); e.waitUntil(caches.open(C).then(c => c.put(key, k))); } return a; }).catch(async () => (await caches.match(key)) || Response.error()));
});
