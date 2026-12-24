// Ultimo Rifugio: tiene una copia del gioco sul dispositivo, per aprirlo anche senza internet.
// Regola: quando internet c'è si prende SEMPRE la versione del sito; la copia serve solo se la rete non risponde.
const NOME = 'ultimo-rifugio-copia-1';
const pulita = r => r.redirected ? new Response(r.body, { headers: r.headers, status: r.status, statusText: r.statusText }) : r;
const chiave = u => u.origin + u.pathname.replace(/index\.html$/, ''); // senza ?v=… e senza index.html: una sola copia della pagina
// alla prima visita la pagina è già stata scaricata dal browser: qui se ne mette via una copia (e le icone)
self.addEventListener('install', e => e.waitUntil((async () => {
  try {
    const cache = await caches.open(NOME), base = self.registration.scope;
    const r = await fetch(base);
    if (r && r.ok) await cache.put(base, pulita(r));
    for (const f of ['manifest.json', 'icon-192.png', 'icon-180.png', 'icon-512.png']) { try { const x = await fetch(base + f); if (x && x.ok) await cache.put(base + f, x); } catch (err) { /* pazienza */ } }
  } catch (err) { /* senza rete: si riprova alla prossima visita */ }
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== NOME && k.indexOf('ultimo-rifugio-') === 0) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  // i caratteri delle scritte: prima la copia (non cambiano), intanto si rinfresca
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith((async () => {
      const cache = await caches.open(NOME), old = await cache.match(r);
      const net = fetch(r).then(x => { if (x && (x.ok || x.type === 'opaque')) cache.put(r, x.clone()).catch(() => {}); return x; });
      if (old) { net.catch(() => {}); return old; }
      return net;
    })());
    return;
  }
  if (u.origin !== self.location.origin || /version\.json$/.test(u.pathname)) return; // il numero di versione si chiede sempre al sito
  const key = chiave(u);
  e.respondWith((async () => {
    const cache = await caches.open(NOME);
    try {
      const fresh = await fetch(key, { cache: 'no-cache' });
      if (fresh && fresh.ok) { const copy = fresh.clone(); cache.put(key, pulita(copy)).catch(() => {}); return pulita(fresh); }
      return (await cache.match(key)) || fresh;
    } catch (err) {
      const old = await cache.match(key);
      if (old) return old;
      throw err;
    }
  })());
});
