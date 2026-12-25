// Ultimo Rifugio: tiene una copia del gioco sul dispositivo, per aprirlo anche senza internet.
// Regola: quando internet c'è si prende SEMPRE la versione del sito; la copia serve solo se la rete non risponde.
// Se la rete c'è ma è lentissima (non risponde entro qualche secondo) si apre subito la copia: intanto la versione
// nuova continua a scaricarsi e finisce nella copia, pronta per la prossima apertura.
const NOME = 'ultimo-rifugio-copia-1';
const ATTESA = 5000; // millesimi di secondo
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
  let finito; const fine = new Promise(res => { finito = res; }); // «fine» si chiude quando la copia è stata aggiornata: fino ad allora questo aiutante resta sveglio
  e.respondWith((async () => {
    try {
      const cache = await caches.open(NOME), old = await cache.match(key);
      let tardi = false;
      const rete = fetch(key, { cache: 'no-cache' }).then(fresh => {
        if (!fresh || !fresh.ok) return old || fresh;
        if (tardi) return cache.put(key, pulita(fresh)).then(() => old, () => old); // la copia è già stata aperta: questa risposta serve solo ad aggiornarla
        cache.put(key, pulita(fresh.clone())).catch(() => {});
        return pulita(fresh);
      });
      rete.then(finito, finito);
      if (!old) return rete; // prima visita: c'è solo la rete
      return Promise.race([rete.catch(() => old), new Promise(res => setTimeout(() => { tardi = true; res(old); }, ATTESA))]);
    } catch (err) { finito(); throw err; }
  })());
  e.waitUntil(fine);
});
